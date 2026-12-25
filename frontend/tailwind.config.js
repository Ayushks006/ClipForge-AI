/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        charcoal: {
          950: "#100E0C",
          900: "#161310",
          850: "#1C1814",
          800: "#26211B",
          700: "#38302A",
          600: "#4A4038",
        },
        slate: {
          50: "#FAF7F1", 100: "#F1EADF", 200: "#E4DACB",
          300: "#CDBFA9", 400: "#A79B88", 500: "#8A7D6B", 600: "#6B5F52",
          700: "#4A4038", 800: "#2E2822", 900: "#1C1814", 950: "#100E0C",
        },
        electric: {
          50: "#FDF6E9",
          100: "#FBEBCB",
          200: "#F6D79B",
          300: "#EFBE6B",
          400: "#E8A33D",
          500: "#D98A2B",
          600: "#B96F1F",
          700: "#96581A",
          800: "#744414",
          900: "#57320F",
        },
        violet: {
          50: "#FAF3EE",
          100: "#F3E2D6",
          200: "#E7C6AE",
          300: "#D8A582",
          400: "#C6865C",
          500: "#B06A42",
          600: "#925434",
          700: "#74412A",
          800: "#57311F",
          900: "#3E2316",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Georgia", "Iowan Old Style", "Times New Roman", "serif"],
        mono: ["ui-monospace", "SF Mono", "Menlo", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.6", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.05)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-glow": "pulseGlow 4s ease-in-out infinite",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-glow": "radial-gradient(ellipse 70% 45% at 50% -10%, rgba(217, 138, 43, 0.14), transparent 70%)",
        "card-gradient": "linear-gradient(180deg, rgba(38, 33, 27, 0.55) 0%, rgba(22, 19, 16, 0.65) 100%)",
      },
    },
  },
  plugins: [],
};
