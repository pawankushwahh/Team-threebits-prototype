/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0F172A', 800: '#1E293B', 700: '#334155' },
        // refined red: softer crimson than Tailwind's default, used for P0 and danger states
        red: { 50: '#fef3f3', 100: '#fde4e4', 200: '#fbcdce', 300: '#f7a8ab', 400: '#ef767b', 500: '#e5484d', 600: '#d93d42', 700: '#b92c31', 800: '#962429', 900: '#7a2125', 950: '#420d10' },
        // shadcn-style design tokens (values live in src/index.css for light + dark)
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        card: { DEFAULT: 'hsl(var(--card) / <alpha-value>)', foreground: 'hsl(var(--card-foreground) / <alpha-value>)' },
        popover: { DEFAULT: 'hsl(var(--popover) / <alpha-value>)', foreground: 'hsl(var(--popover-foreground) / <alpha-value>)' },
        primary: { DEFAULT: 'hsl(var(--primary) / <alpha-value>)', foreground: 'hsl(var(--primary-foreground) / <alpha-value>)' },
        muted: { DEFAULT: 'hsl(var(--muted) / <alpha-value>)', foreground: 'hsl(var(--muted-foreground) / <alpha-value>)' },
        accent: { DEFAULT: 'hsl(var(--accent) / <alpha-value>)', foreground: 'hsl(var(--accent-foreground) / <alpha-value>)' },
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        ring: 'hsl(var(--ring) / <alpha-value>)',
        sidebar: { DEFAULT: 'hsl(var(--sidebar) / <alpha-value>)', border: 'hsl(var(--sidebar-border) / <alpha-value>)' },
        chart: {
          1: 'hsl(var(--chart-1) / <alpha-value>)', 2: 'hsl(var(--chart-2) / <alpha-value>)', 3: 'hsl(var(--chart-3) / <alpha-value>)',
          4: 'hsl(var(--chart-4) / <alpha-value>)', 5: 'hsl(var(--chart-5) / <alpha-value>)',
        },
        brand: { DEFAULT: 'hsl(var(--brand) / <alpha-value>)', foreground: 'hsl(var(--brand-foreground) / <alpha-value>)' },
        success: 'hsl(var(--success) / <alpha-value>)',
        destructive: 'hsl(var(--destructive) / <alpha-value>)',
        warning: 'hsl(var(--warning) / <alpha-value>)',
        saffron: { 50: '#FFF7ED', 100: '#FFEDD5', 400: '#FFB066', 500: '#FF9933', 600: '#E67E22', 700: '#C2410C' },
      },
      fontFamily: {
        sans: ['Geist', 'Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: { xl: '0.75rem', lg: '0.625rem', md: '0.5rem', sm: '0.375rem' },
      keyframes: {
        flash: { '0%': { backgroundColor: 'rgb(37 99 235 / 0.14)' }, '100%': { backgroundColor: 'transparent' } },
        slidein: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
        slideright: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(0)' } },
        fadeup: { '0%': { opacity: 0, transform: 'translateY(6px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        indeterminate: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(300%)' } },
      },
      animation: {
        flash: 'flash 3s ease-out',
        slidein: 'slidein 0.25s ease-out',
        slideright: 'slideright 0.2s ease-out',
        fadeup: 'fadeup 0.3s ease-out both',
        indeterminate: 'indeterminate 1.1s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
