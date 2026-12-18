/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx}", "./src/app/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // CSS variables swap for light (Luminous Precision) / dark (Obsidian + brand)
        primary: {
          main: "var(--color-primary)",
          light: "var(--color-primary-container)",
          dark: "var(--color-primary-dark)",
          soft: "var(--color-primary-soft)",
          muted: "var(--color-primary-muted)",
          on: "var(--color-on-primary)",
        },
        brand: {
          DEFAULT: "var(--color-primary)",
          deep: "var(--color-on-surface)",
          soft: "var(--color-surface-low)",
        },
        surface: {
          DEFAULT: "var(--color-surface)",
          low: "var(--color-surface-low)",
          container: "var(--color-surface-container)",
          high: "var(--color-surface-high)",
          highest: "var(--color-surface-highest)",
        },
        card: "var(--color-card)",
        outline: {
          DEFAULT: "var(--color-outline)",
          variant: "var(--color-outline-variant)",
        },
        "on-surface": {
          DEFAULT: "var(--color-on-surface)",
          variant: "var(--color-on-surface-variant)",
        },
        income: {
          DEFAULT: "var(--color-income)",
          soft: "var(--color-income-soft)",
        },
        expense: {
          DEFAULT: "var(--color-expense)",
          soft: "var(--color-expense-soft)",
        },
        tertiary: "var(--color-tertiary)",
        success: {
          DEFAULT: "var(--color-success)",
          soft: "var(--color-success-soft)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          soft: "var(--color-warning-soft)",
        },
        error: {
          DEFAULT: "var(--color-error)",
          soft: "var(--color-error-soft)",
        },
        info: {
          DEFAULT: "var(--color-info)",
          soft: "var(--color-info-soft)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-numeric)", "ui-monospace", "monospace"],
        numeric: ["var(--font-numeric)", "ui-monospace", "monospace"],
      },
      fontSize: {
        xs: ["var(--text-xs)", { lineHeight: "var(--leading-normal)" }],
        sm: ["var(--text-sm)", { lineHeight: "var(--leading-normal)" }],
        base: ["var(--text-md)", { lineHeight: "var(--leading-normal)" }],
        lg: ["var(--text-lg)", { lineHeight: "var(--leading-tight)" }],
        xl: ["var(--text-xl)", { lineHeight: "var(--leading-tight)" }],
        "2xl": ["var(--text-2xl)", { lineHeight: "var(--leading-tight)" }],
        display: ["var(--text-display)", { lineHeight: "var(--leading-tight)" }],
      },
      spacing: {
        18: "4.5rem",
        72: "18rem",
        gutter: "24px",
        "margin-mobile": "20px",
        section: "var(--space-section)",
        "card-pad": "var(--space-card-padding)",
        "shell-sidebar": "var(--shell-sidebar-width)",
        "page-x": "var(--space-page-x)",
        "page-x-lg": "var(--space-page-x-lg)",
        "page-x-xl": "var(--space-page-x-xl)",
        "shell-y": "var(--space-shell-y)",
        "shell-y-desktop": "var(--space-shell-y-desktop)",
        "shell-y-xl": "var(--space-shell-y-xl)",
      },
      width: {
        "shell-sidebar": "var(--shell-sidebar-width)",
      },
      maxWidth: {
        page: "var(--page-max-width)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        card: "var(--radius-xl)",
        widget: "var(--radius-md)",
        xl: "var(--radius-xl)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        widget: "var(--shadow-card)",
        elevated: "var(--shadow-elevated)",
        glow: "var(--shadow-glow)",
      },
      transitionDuration: {
        fast: "var(--duration-fast)",
        normal: "var(--duration-normal)",
      },
      transitionTimingFunction: {
        standard: "var(--ease-standard)",
      },
      zIndex: {
        1000: "1000",
      },
      screens: {
        /** iPhone 15/18 Pro Max — 2-up density on large phones before `md`. */
        "phone-lg": `${430}px`,
      },
    },
  },
  plugins: [],
};
