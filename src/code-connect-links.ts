/**
 * Code Connect link reader — extracts Figma node IDs from `.figma.tsx` files.
 *
 * WHY THIS EXISTS
 *
 * A Figma Code Connect file (`button.figma.tsx`) is a LINK, not a component:
 *
 *   figma.connect(Button, "https://www.figma.com/design/<fileKey>?node-id=<nodeId>", {...})
 *
 * Two problems without this reader:
 *
 * 1. The component map double-counts. `readdirSync(dir).filter(f => f.endsWith('.tsx'))`
 *    matches BOTH `button.tsx` (the component) and `button.figma.tsx` (the link),
 *    producing two entries for one component — one real, one phantom. A drift report
 *    then shows `Button.figma [unlinked]` directly above `Button [unlinked]`, which
 *    reads as a confused tool.
 *
 * 2. The component map needs a live Figma search to link anything, because
 *    `searchDesignSystem` is the only thing that fills `figmaNodeId`. When no Figma
 *    session is connected, every component comes back `unlinked` and the drift report
 *    is worthless — `70 unlinked, 0 drifted`.
 *
 * But the Code Connect file ALREADY contains the node ID, in plain text, in the repo.
 * Reading it means:
 *   - no live Figma search needed to link a component
 *   - no phantom `.figma.tsx` entries
 *   - the map can be seeded offline, so drift detection can run in CI
 *
 * The live Figma search is still attempted first, because it is authoritative when a
 * session is available. The Code Connect link is the fallback.
 */

import { existsSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'

export interface CodeConnectLink {
  /** Figma file key, e.g. "rerk57DjD30s7oz4zHXwhD" */
  fileKey: string
  /** Figma node id, e.g. "40-41" */
  nodeId: string
}

/**
 * Matches a Figma component URL inside a Code Connect file.
 * Handles both `?node-id=` and `&node-id=` query forms, plus the node-id in a
 * `/design/<key>/<name>?node-id=` path form.
 */
const FIGMA_URL_RE =
  /figma\.com\/design\/([A-Za-z0-9]+)(?:[/?][^"'\s)]*)?[?&]node-id=([0-9]+-[0-9]+)/

/**
 * Reads the Figma node ID out of a `.figma.tsx` Code Connect file.
 * Returns null if the file has no parseable Figma link.
 */
export function readCodeConnectLink(filePath: string): CodeConnectLink | null {
  try {
    if (!existsSync(filePath)) return null
    const source = readFileSync(filePath, 'utf8')
    const match = source.match(FIGMA_URL_RE)
    if (!match) return null
    return { fileKey: match[1], nodeId: match[2] }
  } catch {
    return null
  }
}

/**
 * True when a filename is a Figma Code Connect link file rather than a component.
 *
 * `button.figma.tsx` -> true   (link)
 * `button.tsx`        -> false  (component)
 */
export function isCodeConnectFile(filename: string): boolean {
  return filename.endsWith('.figma.tsx') || filename.endsWith('.figma.ts')
}

/**
 * The component name a Code Connect file refers to, derived from its filename.
 * `button.figma.tsx` -> `Button`
 */
export function codeConnectComponentName(filename: string): string {
  return basename(filename)
    .replace(/\.figma\.tsx?$/, '')
    .replace(/\.tsx?$/, '')
    .split(/[-_]/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

/**
 * True when a filename is a generated Storybook story or test rather than a
 * component source file.
 *
 * `button.stories.tsx` -> true
 * `button.test.tsx`    -> true
 * `button.tsx`         -> false
 *
 * Storybook stories and test files sit next to their components and end in
 * `.tsx`, so a naive `endsWith('.tsx')` scan treats them as components. In a repo
 * with 46 components and 116 generated story/test files that produced 162 map
 * entries instead of 46, and the drift report listed `Accordion.test [unlinked]`
 * as if it were a component.
 */
export function isStoryOrTestFile(filename: string): boolean {
  return (
    filename.endsWith('.stories.tsx') ||
    filename.endsWith('.stories.ts') ||
    filename.endsWith('.test.tsx') ||
    filename.endsWith('.test.ts') ||
    filename.endsWith('.spec.tsx') ||
    filename.endsWith('.spec.ts')
  )
}
