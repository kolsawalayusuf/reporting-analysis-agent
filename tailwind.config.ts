import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17202A",
        muted: "#5D6673",
        line: "#D9DEE7",
        panel: "#F8FAFC",
        accent: "#8B5E3C"
      },
      boxShadow: {
        soft: "0 8px 24px rgba(20, 28, 38, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
