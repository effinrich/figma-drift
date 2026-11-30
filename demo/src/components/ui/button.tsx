import { cva, type VariantProps } from 'class-variance-authority'

/**
 * Demo component. The code side of the drift demo.
 *
 * The Figma side of this component paints the background with a hardcoded
 * violet instead of binding the `primary` token. That is the drift the demo
 * reports, and it is the kind of drift that is invisible in a Figma review and
 * obvious in production.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-lg bg-clip-padding text-sm font-medium',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        outline: 'border-border bg-background',
        secondary: 'bg-secondary text-secondary-foreground'
      },
      size: {
        default: 'h-8 gap-1.5 px-2.5',
        sm: 'h-7 gap-1 px-2 text-xs'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return <button className={buttonVariants({ variant, size })} {...props} />
}

export { Button, buttonVariants }
