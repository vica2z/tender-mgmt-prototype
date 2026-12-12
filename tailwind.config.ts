import type { Config } from "tailwindcss";

// Fluent UI v9 (web light theme) design tokens.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0F6CBD", dark: "#115EA3", darker: "#0F548C", light: "#EBF3FC", soft: "#CFE4FA" },
        ink: { DEFAULT: "#242424", soft: "#616161", faint: "#707070" },
        line: { DEFAULT: "#E0E0E0", strong: "#D1D1D1" },
        canvas: "#F5F5F5",
        suite: "#0F6CBD",
      },
      fontFamily: { sans: ["Segoe UI", "Segoe UI Web (West European)", "-apple-system", "BlinkMacSystemFont", "Roboto", "Helvetica Neue", "Arial", "sans-serif"] },
      borderRadius: { sm: "2px", DEFAULT: "4px", md: "4px", lg: "8px", xl: "12px" },
      boxShadow: {
        card: "0 0 2px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.14)",
        s8: "0 0 2px rgba(0,0,0,0.12), 0 4px 8px rgba(0,0,0,0.14)",
        s16: "0 0 2px rgba(0,0,0,0.12), 0 8px 16px rgba(0,0,0,0.14)",
        s64: "0 0 8px rgba(0,0,0,0.12), 0 32px 64px rgba(0,0,0,0.14)",
        xl: "0 0 8px rgba(0,0,0,0.12), 0 32px 64px rgba(0,0,0,0.14)",
      },
    },
  },
  plugins: [],
};
export default config;
