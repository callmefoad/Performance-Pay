import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

const variantStyles: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "border border-[rgba(19,117,239,0.18)] bg-[linear-gradient(180deg,#3391ff,#1375ef)] text-white shadow-[0_14px_26px_rgba(19,117,239,0.22)] hover:brightness-[1.02]",
  secondary:
    "border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(255,255,255,0.64))] text-[var(--foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-white/90",
  ghost: "text-[var(--foreground)] hover:bg-white/55",
  danger: "border border-[rgba(194,65,12,0.2)] bg-[linear-gradient(180deg,#dc5d22,#c2410c)] text-white hover:opacity-95",
};

const sizeStyles: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3 text-[13px] sm:text-sm",
  md: "h-10 px-4 text-sm sm:h-10.5 sm:px-5",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/35 disabled:cursor-not-allowed disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    />
  );
}
