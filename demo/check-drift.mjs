#!/usr/bin/env node
// Drift demo guard.
//
// Runs the CLI in fixture mode against the three demo components and asserts
// the result is exactly what the demo claims:
//
//   3 components, 2 in sync, 1 drifted, 0 unlinked, 1 difference
//
// The drifted one is Button, whose Figma node paints the background with a
// hardcoded violet instead of binding the `primary` token.
//
// If this exits non-zero, CI fails. That is the point: a demo that drifts for
// the wrong reason is worse than no demo, and a demo that silently stops
// detecting drift is a lie in a video.

import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const cli = join(here, '..', 'dist', 'cli.js')

const stdout = execFileSync(
  process.execPath,
  [cli, 'drift', '--fixture', 'figma-fixture.json', '--json'],
  { cwd: here, encoding: 'utf-8' }
)

const report = JSON.parse(stdout)
const summary = report.summary

const failures = []

function check(label, actual, expected) {
  if (actual !== expected) {
    failures.push(`${label}: expected ${expected}, got ${actual}`)
  }
}

check('total components', summary.totalComponents, 3)
check('in sync', summary.inSync, 2)
check('drifted', summary.drifted, 1)
check('unlinked', summary.unlinked, 0)
check('total differences', summary.totalDifferences, 1)

const button = report.components.find(c => c.componentName === 'Button')
if (!button) {
  failures.push('Button is missing from the report')
} else {
  check('Button status', button.status, 'drifted')
  const difference = button.differences[0]
  if (!difference) {
    failures.push('Button has no difference recorded')
  } else {
    check('difference type', difference.type, 'color')
    if (!difference.description.includes('#7c3aed')) {
      failures.push(
        `Button difference does not name the wrong color: ${difference.description}`
      )
    }
  }
}

const inSync = report.components
  .filter(c => c.componentName !== 'Button')
  .map(c => c.componentName)
  .sort()
  .join(', ')
if (inSync !== 'Badge, Card') {
  failures.push(`expected Badge and Card to be in sync, got: ${inSync || 'none'}`)
}

if (failures.length > 0) {
  console.error('Drift demo guard failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `Drift demo guard passed: ${summary.totalComponents} components, ` +
    `${summary.inSync} in sync, ${summary.drifted} drifted, ` +
    `${summary.unlinked} unlinked.`
)
