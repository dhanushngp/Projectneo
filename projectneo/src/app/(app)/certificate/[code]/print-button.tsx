"use client";

import { NeoButton } from "@/components/neo/button";

export function PrintButton() {
  return (
    <NeoButton variant="ghost" onClick={() => window.print()}>
      Print / Save PDF
    </NeoButton>
  );
}

