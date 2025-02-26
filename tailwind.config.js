/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'lt-blue': {
          light: '#3B82F6',
          DEFAULT: '#2563EB',
          dark: '#1D4ED8',
          darker: '#041E49',
        },
        'lt-red': '#EF4444',
        'lt-yellow': '#F59E0B',
        'lt-green': '#10B981',
        'lt-purple': '#8B5CF6',
        'lt-black': '#111111',
        'deep-blue': '#1A2A44',
        'teal': '#00C4B4',
        'gold': '#FFD700',
        'bright-red': '#FF3B30',
        'off-white': '#E5E7EB',
      },
      fontFamily: {
        sans: ['Montserrat', 'Inter', 'Roboto', 'ui-sans-serif', 'system-ui'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular'],
      },
      boxShadow: {
        'glow-blue': '0 0 20px 0 rgba(59, 130, 246, 0.5)',
        'glow-red': '0 0 20px 0 rgba(239, 68, 68, 0.5)',
        'glow-yellow': '0 0 20px 0 rgba(245, 158, 11, 0.5)',
        'luxury': '0 8px 16px rgba(0, 0, 0, 0.2)',
        'glow-teal': '0 0 10px rgba(0, 196, 180, 0.5)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'noise': "url('/textures/noise.png')",
        'grid': "url('/textures/grid.png')",
      },
      animation: {
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'scroll-hint': 'scroll-hint 2s ease-in-out infinite',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { filter: 'brightness(1) drop-shadow(0 0 10px rgba(255, 255, 255, 0.5))' },
          '50%': { filter: 'brightness(1.3) drop-shadow(0 0 15px rgba(255, 255, 255, 0.8))' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        'scroll-hint': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(10px)' },
        },
      },
      backdropFilter: {
        'none': 'none',
        'blur': 'blur(4px)',
      },
    },
  },
  plugins: [
    // Add a plugin to make backdrop-filter work
    function ({ addUtilities }) {
      const newUtilities = {
        '.backdrop-blur-xs': {
          'backdrop-filter': 'blur(2px)',
        },
        '.backdrop-blur-sm': {
          'backdrop-filter': 'blur(4px)',
        },
        '.backdrop-blur': {
          'backdrop-filter': 'blur(8px)',
        },
        '.backdrop-blur-md': {
          'backdrop-filter': 'blur(12px)',
        },
        '.backdrop-blur-lg': {
          'backdrop-filter': 'blur(16px)',
        },
        '.backdrop-blur-xl': {
          'backdrop-filter': 'blur(24px)',
        },
        '.backdrop-blur-2xl': {
          'backdrop-filter': 'blur(40px)',
        },
        '.backdrop-blur-3xl': {
          'backdrop-filter': 'blur(64px)',
        },
      };
      addUtilities(newUtilities);
    },
  ],
} 