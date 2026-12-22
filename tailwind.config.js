import { defineConfig } from "tailwindcss";

export default defineConfig({
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#173F35",
        "primary-dark": "#102E27",
        "primary-light": "#6F946F",
        agricultural: "#6F946F",
        navy: "#1D2B37",
        background: "#F4F6F4",
        surface: "#FFFFFF",
        "surface-subtle": "#F8FAF8",
        "surface-hover": "#EDF3EE",
        border: "#DCE4DE",
        "border-strong": "#C5D1C8",
        "text-primary": "#24352E",
        "text-secondary": "#506159",
        "text-muted": "#6C7B73",
        "text-inverse": "#FFFFFF",
        "action-primary": "#173F35",
        "action-primary-hover": "#102E27",
        "action-secondary": "#EAF1EB",
        success: "#287A55",
        "success-surface": "#EAF3ED",
        warning: "#916819",
        "warning-surface": "#F7F2E7",
        danger: "#A64C46",
        "danger-surface": "#F8ECEA",
        info: "#41677C",
        "info-surface": "#EDF3F6",
      },
    },
  },
  plugins: [],
});
