import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          muted: 'var(--color-panel-muted)',
          strong: 'var(--color-panel-strong)',
          popover: 'var(--color-panel-popover)',
        },
        // Amdocs-inspired color palette
        'amdocs': {
          'purple': '#6B2D7B',
          'violet': '#8B4CA0',
          'magenta': '#C73B6D',
          'coral': '#E85D4C',
          'orange': '#F5A623',
          'teal': '#00A69C',
          'navy': '#1A1F36',
          'slate': '#2D3748',
        },
        // KPI Status colors
        'kpi': {
          'excellent': '#10B981',
          'good': '#34D399',
          'warning': '#FBBF24',
          'critical': '#EF4444',
          'na': '#6B7280',
        }
      },
      fontFamily: {
        'display': ['Clash Display', 'system-ui', 'sans-serif'],
        'body': ['Satoshi', 'system-ui', 'sans-serif'],
        'mono': ['JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'mesh-gradient': 'linear-gradient(135deg, #1A1F36 0%, #2D3748 50%, #1A1F36 100%)',
        'aurora': 'linear-gradient(135deg, rgba(107,45,123,0.4) 0%, rgba(0,166,156,0.3) 50%, rgba(199,59,109,0.4) 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
export default config

