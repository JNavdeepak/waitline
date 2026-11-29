import type { Config } from "tailwindcss";

// Every color is a CSS variable (see index.css) so light/dark share one set of class names.
const c = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { bg: c("bg"), surface: c("surface"), ink: c("ink"), mute: c("mute"), line: c("line"), soft: c("soft"), accent: c("accent"), ok: c("ok"), warn: c("warn"), danger: c("danger") },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        serif: ["Newsreader", "Georgia", "serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      spacing: { u: "16px", w: "32px" }, // the 16px / 32px rhythm from the design brief
    },
  },
} satisfies Config;
