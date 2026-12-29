/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          // Light catalog surface
          DEFAULT: '#F4F7FA',
          50: '#FFFFFF',
          100: '#F8FAFC',
          200: '#F1F5F9',
          300: '#E2E8F0',
          400: '#CBD5E1',
          500: '#94A3B8',
          600: '#64748B',
          700: '#475569',
          800: '#334155',
          900: '#162030',
        },
        foreground: {
          DEFAULT: '#162030',
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        button: {
          DEFAULT: '#1A4334',
          text: '#FFFFFF',
          // 200/300 used as hover:bg-button-200 / hover:text-button-200 — must stay dark enough for white text
          50: '#E8F0EB',
          100: '#D5E4DB',
          200: '#0F241C',
          300: '#1A4334',
          400: '#24543F',
          500: '#3D6B56',
          600: '#1A4334',
          700: '#24543F',
          800: '#14362A',
          900: '#0F241C',
        },
        teal: {
          50: '#E8F0EB',
          100: '#D5E4DB',
          200: '#B7CFC3',
          300: '#8AAF9D',
          400: '#5D8A75',
          500: '#3D6B56',
          600: '#24543F',
          700: '#1A4334',
          800: '#14362A',
          900: '#0F241C',
          950: '#0A1813',
        },
        contrast: {
          DEFAULT: '#FFFFFF',
          50: '#FFFFFF',
          100: '#F8FAFC',
          200: '#F1F5F9',
          300: '#E2E8F0',
          400: '#CBD5E1',
          500: '#94A3B8',
          600: '#64748B',
          700: '#475569',
          800: '#334155',
          900: '#162030',
        },
        // Mapped to Annviya green so legacy text-red-* classes follow the house accent
        red: {
          50: '#E8F0EB',
          100: '#D5E4DB',
          200: '#B7CFC3',
          300: '#8AAF9D',
          400: '#5D8A75',
          500: '#3D6B56',
          600: '#1A4334',
          700: '#24543F',
          800: '#14362A',
          900: '#7F1D1D',
        },
        // Grey color scale for secondary elements
        grey: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
        shadow: {
          // StorePilot shadow color: RGB(18, 18, 18) = #121212
          DEFAULT: '#121212',
        },
        'account-menu': {
          DEFAULT: '#FFFFFF',
        },
        dark: {
          DEFAULT: '#2d2d2d',
          50: '#f5f5f5',
          100: '#e5e5e5',
          200: '#d4d4d4',
          300: '#a3a3a3',
          400: '#737373',
          500: '#525252',
          600: '#404040',
          700: '#2d2d2d',
          800: '#262626',
          900: '#1a1a1a',
        },
        premium: {
          black: {
            DEFAULT: '#2d2d2d',
            50: '#3a3a3a',
            100: '#353535',
            200: '#2d2d2d',
            300: '#262626',
            400: '#1f1f1f',
            500: '#1a1a1a',
            // StorePilot dark gray variants
            charcoal: '#2d2d2d',
            'deep-slate': '#262626',
            'rich-black': '#1a1a1a',
            'velvet-black': '#1f1f1f',
          },
        },
        gold: {
          // Golden accents for premium highlights - icons.com style
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706', // Primary gold
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        accent: {
          // Context-based accent colors
          success: '#10b981', // Green for success
          warning: '#f59e0b', // Gold for warnings
          error: '#dc2626', // Red for errors
          info: '#3b82f6', // Blue for info
          red: '#dc2626', // Primary red accent
          gold: '#d97706', // Primary gold accent
          grey: '#6b7280', // Primary grey accent
        },
      },
      boxShadow: {
        'glow-red': '0 0 20px rgba(26, 67, 52, 0.25)',
        'glow-red-lg': '0 0 30px rgba(26, 67, 52, 0.35)',
        'glow-gold': '0 0 20px rgba(245, 158, 11, 0.3)',
        'glow-gold-lg': '0 0 30px rgba(245, 158, 11, 0.5)',
        'glass': '0 4px 24px 0 rgba(22, 32, 48, 0.08)',
        'glass-lg': '0 8px 32px 0 rgba(22, 32, 48, 0.12)',
        'glass-red': '0 8px 32px 0 rgba(26, 67, 52, 0.15)',
        'glass-gold': '0 8px 32px 0 rgba(245, 158, 11, 0.2)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

