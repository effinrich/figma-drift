import { cva, type VariantProps } from 'class-variance-authority'

/**
 * Demo component. In sync with Figma: both sides use the `secondary` token.
 */
const badgeVariants = cva(
  'inline-flex h-5 items-center justify-center rounded-4xl px-2 text-xs font-medium',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
)

function Badge({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={badgeVariants({ variant })} {...props} />
}

export { Badge, badgeVariants }
