import { describe, it, expect } from 'vitest'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  loadFixture,
  createFixtureCaller,
  fixtureModeRefuses,
  READ_ONLY_SUBCOMMANDS
} from '../fixture'
import { createFigmaMCPAdapter } from '../adapters/figma-mcp'

const FIXTURE = {
  fileKey: 'demoFileKey',
  variables: {
    name: 'Colors',
    modes: ['Light'],
    variables: [
      { name: 'secondary', valuesByMode: { Light: '#475569' } }
    ]
  },
  search: [{ nodeId: '1:10', name: 'Button', pageName: 'Components' }],
  nodes: {
    '1:10': {
      id: '1:10',
      name: 'Button',
      cornerRadius: 10,
      children: [
        {
          id: '1:10-bg',
          name: 'Background',
          type: 'RECTANGLE',
          fills: [
            {
              type: 'SOLID',
              visible: true,
              color: { r: 0.4862745, g: 0.227451, b: 0.9294118, a: 1 }
            }
          ]
        }
      ]
    }
  }
}

function writeFixture(contents: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'figma-drift-fixture-'))
  const path = join(dir, 'fixture.json')
  writeFileSync(path, JSON.stringify(contents), 'utf-8')
  return path
}

describe('loadFixture', () => {
  it('reads a fixture file from disk', () => {
    const path = writeFixture(FIXTURE)
    const fixture = loadFixture(path)

    expect(fixture.fileKey).toBe('demoFileKey')
    expect(Object.keys(fixture.nodes)).toEqual(['1:10'])
  })

  it('defaults the file key when the fixture omits it', () => {
    const path = writeFixture({ nodes: {} })
    expect(loadFixture(path).fileKey).toBe('fixture-file-key')
  })

  it('throws a readable error when the file does not exist', () => {
    expect(() => loadFixture('/tmp/definitely-not-here-12345.json')).toThrow(
      /Fixture file not found/
    )
  })

  it('throws when the fixture has no nodes object', () => {
    const path = writeFixture({ fileKey: 'x' })
    expect(() => loadFixture(path)).toThrow(/missing a "nodes" object/)
  })

  it('throws when the file is not valid JSON', () => {
    const dir = mkdtempSync(join(tmpdir(), 'figma-drift-fixture-'))
    const path = join(dir, 'broken.json')
    writeFileSync(path, '{ not json', 'utf-8')
    expect(() => loadFixture(path)).toThrow(/not valid JSON/)
  })
})

describe('createFixtureCaller', () => {
  it('serves a node payload for get_design_context', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const content = await caller('get_design_context', { nodeId: '1:10' })

    expect(JSON.parse(content).name).toBe('Button')
  })

  it('accepts the dashed node ID a Code Connect link carries', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const content = await caller('get_design_context', { nodeId: '1-10' })

    expect(JSON.parse(content).name).toBe('Button')
  })

  it('throws for a node the fixture does not have', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))

    await expect(
      caller('get_design_context', { nodeId: '9:99' })
    ).rejects.toThrow(/Fixture has no node "9:99"/)
  })

  it('serves the variable collection for get_variable_defs', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const content = await caller('get_variable_defs', { nodeId: '1:10' })

    expect(JSON.parse(content).name).toBe('Colors')
  })

  it('serves search hits for search_design_system', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const content = await caller('search_design_system', { query: 'Button' })

    expect(JSON.parse(content)[0].nodeId).toBe('1:10')
  })

  it('falls back to matching node names when there is no search list', async () => {
    const fixture = { ...FIXTURE, search: undefined }
    const caller = createFixtureCaller(loadFixture(writeFixture(fixture)))
    const content = await caller('search_design_system', { query: 'butt' })

    expect(JSON.parse(content)[0].name).toBe('Button')
  })

  it('rejects a tool the fixture does not implement', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))

    await expect(caller('some_other_tool', {})).rejects.toThrow(
      /does not implement the "some_other_tool" tool/
    )
  })
})

describe('fixture mode through the adapter', () => {
  it('produces a design context with no Figma session', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const adapter = createFigmaMCPAdapter(caller, { fileKey: 'demoFileKey' })

    const context = await adapter.getDesignContext('1:10')

    expect(context.truncated).toBe(false)
    expect(JSON.parse(context.content).name).toBe('Button')
  })

  it('does not throw a connection error when the fixture is missing a node', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const adapter = createFigmaMCPAdapter(caller, {
      fileKey: 'demoFileKey',
      maxRetries: 0
    })

    await expect(adapter.getDesignContext('9:99')).rejects.toThrow()
  })
})

describe('fixture mode is read-only', () => {
  it('refuses the subcommands that change something', () => {
    expect(fixtureModeRefuses('push')).toBe(true)
    expect(fixtureModeRefuses('pull')).toBe(true)
    expect(fixtureModeRefuses('all')).toBe(true)
  })

  it('allows the subcommands that only read', () => {
    expect(fixtureModeRefuses('init')).toBe(false)
    expect(fixtureModeRefuses('drift')).toBe(false)
    expect(fixtureModeRefuses('stories')).toBe(false)
  })

  it('lists exactly the write subcommands', () => {
    expect([...READ_ONLY_SUBCOMMANDS]).toEqual(['push', 'pull', 'all'])
  })

  it('reports a failed write rather than a fake success', async () => {
    const caller = createFixtureCaller(loadFixture(writeFixture(FIXTURE)))
    const content = await caller('use_figma', {
      script: 'figma.createRectangle()',
      description: 'test'
    })

    const result = JSON.parse(content)
    expect(result.success).toBe(false)
    expect(result.error).toMatch(/read-only/)
  })
})
