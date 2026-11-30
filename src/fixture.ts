// Fixture mode — run drift detection with no Figma session at all.
//
// WHY THIS EXISTS
//
// The CLI's MCP caller is a stub that throws. Every run without a live Figma
// session used to report "70 unlinked, 0 drifted": 70 identical lines of a
// question mark. That is useless for a demo and useless in CI.
//
// The adapter already accepts an injected caller — `createAdapter(mockCaller)`
// in the tests proves it — so the whole gap was a way to load that caller
// from a file instead of from a test.
//
// A fixture is a JSON file that stands in for the Figma API:
//
// {
//   "fileKey": "demo-file-key",
//   "nodes": {
//     "1:10": { "name": "Button", "children": [ ... ] }
//   },
//   "variables": { "name": "Colors", "modes": ["Light"], "variables": [ ... ] },
//   "search": [ { "nodeId": "1:10", "name": "Button" } ]
// }
//
// Each node payload is exactly what `get_design_context` would have returned,
// so the snapshot extractor parses it unchanged.

import { readFileSync, existsSync } from 'node:fs'
import type { MCPToolCaller } from './adapters/figma-mcp'

/** A single Figma node, as `get_design_context` would return it. */
export type FixtureNode = Record<string, unknown>

/** A search hit, as `search_design_system` would return it. */
export type FixtureSearchHit = {
  nodeId: string
  name: string
  pageName?: string
  description?: string
}

/** The on-disk fixture format. */
export type FixtureFile = {
  /** Figma file key reported to the adapter. */
  fileKey?: string
  /** nodeId → design-context payload. */
  nodes: Record<string, FixtureNode>
  /** A variable collection, as `get_variable_defs` would return it. */
  variables?: Record<string, unknown>
  /** Search hits, as `search_design_system` would return them. */
  search?: FixtureSearchHit[]
}

/**
 * Load a fixture file from disk.
 * Throws with a readable message rather than a JSON parse error.
 */
export function loadFixture(path: string): FixtureFile {
  if (!existsSync(path)) {
    throw new Error(
      `Fixture file not found: ${path}\n` +
        'Pass --fixture <path>, or set FIGMA_DRIFT_FIXTURE.'
    )
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(path, 'utf-8'))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Fixture file is not valid JSON: ${path}\n${message}`, {
      cause: error
    })
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`Fixture file must contain a JSON object: ${path}`)
  }

  const fixture = parsed as Partial<FixtureFile>
  if (!fixture.nodes || typeof fixture.nodes !== 'object') {
    throw new Error(
      `Fixture file is missing a "nodes" object: ${path}\n` +
        'Each key is a Figma node ID and each value is the design-context payload.'
    )
  }

  return {
    fileKey: fixture.fileKey ?? 'fixture-file-key',
    nodes: fixture.nodes,
    variables: fixture.variables,
    search: fixture.search ?? []
  }
}

/**
 * Create an MCP tool caller that serves a fixture instead of a live Figma
 * session.
 *
 * The tool surface matches the Figma MCP server exactly, so nothing downstream
 * knows the difference:
 *   get_design_context   → the node payload, as JSON
 *   get_metadata         → a node map, as JSON
 *   get_variable_defs    → the variable collection, as JSON
 *   search_design_system → matching search hits, as JSON
 *   get_screenshot       → a placeholder string
 *   use_figma            → records the script and reports success
 */
export function createFixtureCaller(fixture: FixtureFile): MCPToolCaller {
  /**
   * Resolve a node ID to its payload.
   *
   * Figma node IDs are written "1:10" internally and "1-10" in a URL. A Code
   * Connect link carries the dashed form, because that is what a
   * `?node-id=` query parameter uses. The real API accepts both, so the
   * fixture accepts both.
   */
  const resolveNode = (nodeId: string): FixtureNode | undefined => {
    const direct = fixture.nodes[nodeId]
    if (direct) return direct

    const swapped = nodeId.includes(':')
      ? nodeId.replace(/:/g, '-')
      : nodeId.replace(/-/g, ':')

    return fixture.nodes[swapped]
  }

  return async (
    toolName: string,
    args: Record<string, unknown>
  ): Promise<string> => {
    switch (toolName) {
      case 'get_design_context': {
        const nodeId = String(args.nodeId ?? '')
        const node = resolveNode(nodeId)
        if (!node) {
          throw new Error(
            `Fixture has no node "${nodeId}". ` +
              `Known nodes: ${Object.keys(fixture.nodes).join(', ') || 'none'}`
          )
        }
        return JSON.stringify(node)
      }

      case 'get_metadata': {
        const nodeId = String(args.nodeId ?? '')
        const node = resolveNode(nodeId)
        if (!node) {
          throw new Error(`Fixture has no node "${nodeId}"`)
        }
        const children = Array.isArray(node['children']) ? node['children'] : []
        const nodes = [
          { id: nodeId, name: String(node['name'] ?? '') },
          ...children.map((child) => {
            const c = child as Record<string, unknown>
            return { id: `${nodeId}-child`, name: String(c['name'] ?? '') }
          })
        ]
        return JSON.stringify({ nodes })
      }

      case 'get_variable_defs': {
        if (!fixture.variables) {
          throw new Error('Fixture has no "variables" collection')
        }
        return JSON.stringify(fixture.variables)
      }

      case 'search_design_system': {
        const query = String(args.query ?? '').toLowerCase()
        const explicit = fixture.search ?? []

        // An explicit search list wins. Otherwise, match on node name.
        const hits = explicit.length
          ? explicit
          : Object.entries(fixture.nodes)
              .filter(([, node]) =>
                String(node['name'] ?? '').toLowerCase().includes(query)
              )
              .map(([nodeId, node]) => ({
                nodeId,
                name: String(node['name'] ?? ''),
                pageName: String(node['pageName'] ?? 'Fixture')
              }))

        return JSON.stringify(hits)
      }

      case 'get_screenshot': {
        return `fixture://screenshot/${String(args.nodeId ?? '')}`
      }

      case 'use_figma': {
        // Fixture mode is read-only. Reporting success here would let a
        // caller believe it changed a Figma file, which it did not.
        return JSON.stringify({
          success: false,
          output: '',
          error:
            'Fixture mode is read-only. No Figma file was changed. ' +
            'Use a live Figma session to apply changes.'
        })
      }

      default:
        throw new Error(
          `Fixture mode does not implement the "${toolName}" tool. ` +
            'Implement it in createFixtureCaller if the pipeline needs it.'
        )
    }
  }
}

/**
 * Subcommands that change something and are therefore refused in fixture mode.
 *
 * `push` would report changes that never reached Figma. `pull` rewrites React
 * source files. `all` does both, and writes Storybook stories. A CI run or a
 * recorded demo must not do any of that.
 */
export const READ_ONLY_SUBCOMMANDS = ['push', 'pull', 'all'] as const

/**
 * Whether a subcommand must be refused because fixture mode is read-only.
 */
export function fixtureModeRefuses(subcommand: string): boolean {
  return (READ_ONLY_SUBCOMMANDS as readonly string[]).includes(subcommand)
}
