import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0F6CBD", dark: "#115EA3", light: "#EBF3FC" },
        ink: { DEFAULT: "#242424", soft: "#616161", faint: "#8A8A8A" },
        line: "#E0E0E0",
        canvas: "#F5F5F5",
      },
      fontFamily: { sans: ["Segoe UI", "system-ui", "-apple-system", "Arial", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(0,0,0,0.08), 0 0 1px rgba(0,0,0,0.12)" },
    },
  },
  plugins: [],
};
export default config;
