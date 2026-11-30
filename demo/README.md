# Drift demo

Three components, a recorded Figma file, and a guard that fails if the demo
stops detecting drift.

## Run it

```bash
cd demo
node ../dist/cli.js init --fixture figma-fixture.json
node ../dist/cli.js drift --fixture figma-fixture.json
node check-drift.mjs
```

## What it shows

```
Components: 3 total, 2 in-sync, 1 drifted, 0 unlinked
Total differences: 1

✓ Badge [in-sync]
✗ Button [drifted]
  color: Figma has hardcoded color #7c3aed for fill at Button/Background (not bound to a token)
✓ Card [in-sync]
```

- **Button** drifts. Its Figma node paints the background with a hardcoded
  violet while the code says `bg-primary`. That is the kind of drift nobody
  catches in a Figma review and everybody sees in production.
- **Badge** and **Card** are in sync. A tool that only ever shouts is not a
  tool you can trust, so the demo proves the quiet case too.
- **0 unlinked.** All three components are linked to their Figma nodes with no
  Figma session, because each one has a Code Connect file in the repo holding
  its node ID.

## The files

| File | What it is |
|---|---|
| `src/components/ui/button.tsx` | Code side. `bg-primary`, `bg-clip-padding`. |
| `src/components/ui/badge.tsx` | Code side. `bg-secondary`. |
| `src/components/ui/card.tsx` | Code side. `bg-card`. |
| `src/components/ui/*.figma.tsx` | Code Connect links. These hold the Figma node IDs. |
| `figma-fixture.json` | The recorded Figma file. The Button node has the wrong color. |
| `.figma-drift.json` | Config. Points the scan at `src/components/ui`. |
| `check-drift.mjs` | The guard. Asserts 3 / 2 in sync / 1 drifted / 0 unlinked. |

## Why the guard

A demo that drifts for the wrong reason is worse than no demo. A demo that
silently stops detecting drift is a lie in a video. `check-drift.mjs` asserts
the exact shape of the result, including that the difference names `#7c3aed`,
and CI runs it on every push.

## Changing the wrong color

Edit the fill in `figma-fixture.json` under `nodes["1:10"].children[0].fills[0]`.
If you change the color, change the assertion in `check-drift.mjs` too, or the
guard will fail, which is the point.
