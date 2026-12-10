/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EAF3FF',
          100: '#D3E7FF',
          200: '#A9CEFF',
          300: '#74AEF9',
          400: '#3B8DEE',
          500: '#0066CC',
          600: '#0057B8',
          700: '#004494',
          800: '#003472',
          900: '#00254F',
          DEFAULT: '#0057B8',
        },
        skysoft: '#F0F7FF',
        gold: '#C5963E',
        ink: '#0F172A',
        muted: '#475569',
        line: '#E2E8F0',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 12px 32px -20px rgba(15, 23, 42, 0.28)',
        lifted: '0 18px 40px -18px rgba(0, 87, 184, 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.28s ease-out both',
        'pop-in': 'pop-in 0.18s ease-out both',
      },
    },
  },
  plugins: [],
};
