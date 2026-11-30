import { figma } from '@figma/plugin-typings'

/**
 * Figma Code Connect link for the Button component.
 *
 * The node ID lives in this file, in plain text, in the repo. That is what
 * lets `figma-drift` link a component to its Figma node with no Figma session
 * at all, so drift detection can run offline and in CI.
 */
figma.connect(
  Button,
  'https://www.figma.com/design/demoFileKey?node-id=1-10',
  {
    props: {
      variant: {
        default: { variant: 'default' },
        secondary: { variant: 'secondary' }
      },
      size: {
        default: { size: 'default' },
        sm: { size: 'sm' }
      }
    }
  }
)
