import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type HTMLAttributes,
} from "react";
import { Button as BaseButton, buttonVariants, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Use existing variants on links without the shared button's loading-child slot. */
export function Button({ asChild, children, className, variant, size, ...props }: ButtonProps) {
  if (!asChild)
    return (
      <BaseButton
        {...props}
        variant={variant}
        size={size}
        className={cn("reader-control", className)}
      >
        {children}
      </BaseButton>
    );
  const child = Children.only(children);
  if (!isValidElement<HTMLAttributes<HTMLElement>>(child)) return null;
  return cloneElement(child as ReactElement<HTMLAttributes<HTMLElement>>, {
    ...props,
    className: cn(
      buttonVariants({ variant, size }),
      "reader-control",
      className,
      child.props.className,
    ),
  });
}
