/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx,mdx}', '../../packages/*/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#C2410C',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#9A3412',
          foreground: '#FFFFFF',
        },
        accent: {
          DEFAULT: '#2563EB',
          foreground: '#FFFFFF',
        },
        background: {
          DEFAULT: '#FFF7ED',
        },
        canvas: {
          DEFAULT: '#FFF7ED',
        },
        foreground: {
          DEFAULT: '#0F172A',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#0F172A',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          foreground: '#0F172A',
        },
        muted: {
          DEFAULT: '#FDF4F0',
          foreground: '#475569',
        },
        border: {
          DEFAULT: '#FCEAE1',
        },
        ring: {
          DEFAULT: '#C2410C',
        },
        success: {
          DEFAULT: '#16A34A',
          foreground: '#FFFFFF',
        },
        warning: {
          DEFAULT: '#B45309',
          foreground: '#FFFFFF',
        },
        destructive: {
          DEFAULT: '#DC2626',
          foreground: '#FFFFFF',
        },
        hostel: '#C2410C',
        mess: '#059669',
        payment: '#0D9488',
        security: '#0369A1',
        notice: '#D97706',
        ai: '#2563EB',
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '16px',
        arch: '32px 32px 12px 12px',
        pill: '9999px',
      },
      fontFamily: {
        heading: ['var(--font-outfit)', 'sans-serif'],
        body: ['var(--font-jakarta)', 'sans-serif'],
      },
      boxShadow: {
        sm: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px 0 rgba(15, 23, 42, 0.03)',
        md: '0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)',
        lg: '0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)',
        card: '0 2px 8px 0 rgba(234, 88, 12, 0.06)',
      },
    },
  },
  plugins: [],
};
