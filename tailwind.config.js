/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#09090b",
          subtle: "#0e0e11",
          card: "#121215",
          elevated: "#18181b",
          hover: "#1e1e23",
        },
        line: {
          subtle: "#1f1f24",
          DEFAULT: "#27272a",
          strong: "#3f3f46",
        },
        ink: {
          primary: "#f4f4f5",
          secondary: "#a1a1aa",
          muted: "#94949e",
        },
        accent: {
          DEFAULT: "#10b981",
          foreground: "#05150e",
        },
        sentiment: {
          positive: "#22c55e",
          neutral: "#a1a1aa",
          negative: "#f43f5e",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        caption: ["0.75rem", { lineHeight: "1.125rem", letterSpacing: "0.01em" }],
        body: ["0.875rem", { lineHeight: "1.375rem", letterSpacing: "-0.006em" }],
        "body-lg": ["1rem", { lineHeight: "1.625rem", letterSpacing: "-0.011em" }],
        "heading-sm": ["1.125rem", { lineHeight: "1.625rem", letterSpacing: "-0.014em" }],
        "heading-md": ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.02em" }],
        "heading-lg": ["2.25rem", { lineHeight: "2.625rem", letterSpacing: "-0.025em" }],
        display: ["3.5rem", { lineHeight: "1.08", letterSpacing: "-0.03em" }],
      },
      borderRadius: {
        control: "8px",
        card: "12px",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.03)",
        elevated: "0 10px 28px -6px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04)",
      },
      spacing: {
        sidebar: "15rem",
        touch: "2.75rem",
      },
      transitionDuration: {
        fast: "150ms",
        base: "200ms",
        slow: "250ms",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      animation: {
        "slide-in": "slide-in 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fade-in 180ms ease-out",
        "pulse-live": "pulse-live 2s ease-in-out infinite",
      },
      keyframes: {
        "slide-in": {
          "0%": { transform: "translateY(-6px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-live": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
      },
    },
  },
  plugins: [],
}
