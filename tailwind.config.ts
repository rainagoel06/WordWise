import type { Config } from "tailwindcss";
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#171614",
        surface: "#292522",
        ember: "#A84F2A",
        brass: "#B08D57",
        warm: "#E4D8C8",
      },
      fontFamily: {
        serif: ["var(--serif)", "Georgia", "serif"],
        sans: ["var(--sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
