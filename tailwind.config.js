import { defineConfig } from "tailwindcss";

export default defineConfig({
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#2E7D32",
        secondary: "#1565C0",
        accent: "#FFA000",
        danger: "#D32F2F",
        success: "#388E3C",
        warning: "#F57C00",
      },
    },
  },
  darkMode: "media",
  plugins: [],
});