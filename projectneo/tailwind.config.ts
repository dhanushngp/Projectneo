import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        neo: {
          bg: "#0B0F17",
          panel: "#0F172A",
          text: "#E6EEF9",
          muted: "#9FB3C8",
          brand: "#7C3AED",
          brand2: "#22C55E",
          danger: "#EF4444"
        }
      }
    }
  },
  plugins: []
} satisfies Config;

