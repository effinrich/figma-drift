import { figma } from '@figma/plugin-typings'

/**
 * Figma Code Connect link for the Badge component.
 * See button.figma.tsx for why the node ID lives in the repo.
 */
figma.connect(
  Badge,
  'https://www.figma.com/design/demoFileKey?node-id=1-11',
  {
    props: {
      variant: {
        default: { variant: 'default' },
        secondary: { variant: 'secondary' }
      }
    }
  }
)
