import type { Config } from "tailwindcss";

const hsl = (v: string) => `hsl(var(--${v}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      colors: {
        background: hsl("background"),
        foreground: hsl("foreground"),
        surface: hsl("surface"),
        page: hsl("page"),
        border: hsl("border"),
        muted: { DEFAULT: hsl("muted"), foreground: hsl("muted-foreground") },
        primary: { DEFAULT: hsl("primary"), foreground: hsl("primary-foreground") },
        danger: hsl("critical"),
        warn: hsl("medium"),
        ok: hsl("pass"),
        info: hsl("low"),
      },
      borderRadius: { card: "14px", input: "10px" },
    },
  },
} satisfies Config;
