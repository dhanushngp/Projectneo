import type { LabelHTMLAttributes } from "react";

export function NeoLabel({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`text-xs text-neo-muted ${className}`} {...props} />;
}

