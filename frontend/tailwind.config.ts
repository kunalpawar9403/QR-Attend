import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#14213D',
          'navy-light': '#1E2F54',
          'navy-dark': '#0B1530',
          orange: '#FF6B00',
          'orange-bright': '#FF7A00',
          'orange-soft': '#FFF3EB',
          'light-blue': '#EEF3FF',
          success: '#16A34A',
          'success-soft': '#DCFCE7',
          blue: '#2878D0',
          'blue-hover': '#2063B0',
          'blue-soft': '#EBF3FC',
          teal: '#14B8A6',
          'teal-soft': '#E6F8F6',
          amber: '#F59E0B',
          'amber-soft': '#FEF5E6',
          white: '#FFFFFF',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F8FAFC',
          subtle: '#F1F5F9',
          border: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      spacing: {
        sidebar: 'var(--sidebar-width)',
        topbar: 'var(--topbar-height)',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        elevated: 'var(--shadow-elevated)',
      },
    },
  },
  plugins: [],
};

export default config;
