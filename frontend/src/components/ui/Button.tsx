import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const styles: Record<Variant, string> = {
  primary:
    "bg-linear-to-r from-primary-start to-primary-end text-white hover:brightness-110 active:bg-pressed active:bg-none",
  outline:
    "border border-primary-start text-primary-end bg-transparent hover:bg-primary-start/10",
  danger:
    "border border-danger/40 text-danger bg-transparent hover:bg-danger/10",
};

export default function Button({
  variant = "primary",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`h-12 w-full rounded-lg px-4 text-sm font-medium leading-5 transition
        disabled:cursor-not-allowed disabled:bg-disabled disabled:bg-none disabled:text-white
        ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}