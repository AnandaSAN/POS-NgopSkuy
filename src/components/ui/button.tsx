import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary:
    "border border-line-strong bg-surface text-ink hover:bg-brand-soft",
  ghost: "text-brand hover:bg-brand-soft disabled:bg-transparent",
  danger: "bg-danger text-white hover:brightness-90",
};

const sizes = {
  md: "h-11 px-4 text-sm",
  lg: "h-14 px-6 text-lg",
  icon: "size-11",
};

export interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:border-transparent disabled:text-muted disabled:bg-line",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
