import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "danger";

export function NeoButton({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition border";
  const variants: Record<Variant, string> = {
    primary: "bg-neo-brand text-white border-white/10 hover:bg-neo-brand/90",
    ghost: "bg-transparent text-neo-text border-white/10 hover:bg-white/5",
    danger: "bg-neo-danger text-white border-white/10 hover:bg-neo-danger/90"
  };

  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

