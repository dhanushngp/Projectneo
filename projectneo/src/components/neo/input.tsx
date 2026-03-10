import type { InputHTMLAttributes } from "react";

export function NeoInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-neo-text placeholder:text-neo-muted focus:border-white/20 ${className}`}
      {...props}
    />
  );
}

