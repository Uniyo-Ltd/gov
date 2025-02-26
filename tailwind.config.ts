import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Lithuania national colors
        'lt-yellow': '#FFB915',
        'lt-green': '#006A44',
        'lt-red': '#C1272D',
        
        // Base palette
        'lt-blue': '#1E88E5',
        'lt-blue-light': '#64B5F6',
        'lt-blue-dark': '#0D47A1',
        'lt-gray': '#F5F6F5',
        'lt-gray-dark': '#4A4A4A',
        
        // Keep legacy neon colors for backward compatibility
        'neon-blue': '#00f0ff',
        'neon-purple': '#8a2be2',
        'neon-pink': '#ff10f0',
        'neon-green': '#0fff50',
        
        // Glass styles
        'glass-dark': '#090b10',
        'glass-light': '#cbd5e1',
        'background-dark': '#040613',
        'background-card': '#060818',
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Roboto", "system-ui", "sans-serif"],
      },
      fontSize: {
        'heading': '24px',
        'body': '16px',
        'label': '12px',
      },
      boxShadow: {
        // Lithuania theme shadows
        'lt-card': '0 4px 20px rgba(0, 0, 0, 0.08)',
        'lt-button': '0 2px 4px rgba(0, 0, 0, 0.1)',
        'lt-hover': '0 6px 24px rgba(0, 0, 0, 0.12)',
        
        // Keep legacy shadows
        'neon': '0 0 15px rgba(0, 240, 255, 0.3)',
        'neon-blue': '0 0 10px rgba(0, 240, 255, 0.3)',
        'neon-pink': '0 0 10px rgba(255, 16, 240, 0.3)',
        'neon-green': '0 0 10px rgba(15, 255, 80, 0.3)',
        'neon-yellow': '0 0 10px rgba(255, 227, 2, 0.3)',
        'neon-purple': '0 0 10px rgba(138, 43, 226, 0.3)',
        '3d-panel': '0 8px 16px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      },
      animation: {
        'glow': 'glow 2s ease-in-out infinite alternate',
        'pulse-slow': 'pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'gradient': 'gradient 15s linear infinite',
        'spin-slow': 'spin 3s linear infinite',
        'dash': 'dash 1.5s ease-in-out infinite',
        'ping-slow': 'ping-slow 3s cubic-bezier(0, 0, 0.2, 1) infinite',
        'pulse': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flow': 'flow 3s ease-in-out infinite',
        'bounce-subtle': 'bounce-subtle 2s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 10px rgba(255, 255, 255, 0.1)' },
          '100%': { boxShadow: '0 0 20px rgba(255, 255, 255, 0.2)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        gradient: {
          '0%, 100%': {
            'background-position': '0% 50%',
          },
          '50%': {
            'background-position': '100% 50%',
          },
        },
        dash: {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        flow: {
          '0%': { transform: 'translateX(0) translateY(0)' },
          '50%': { transform: 'translateX(15px) translateY(-5px)' },
          '100%': { transform: 'translateX(0) translateY(0)' },
        },
        'bounce-subtle': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'gradient-lt': 'linear-gradient(135deg, #1E88E5, #64B5F6)',
        'grid-lines': 'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
        'lt-card-pattern': 'radial-gradient(circle at 100% 100%, transparent 15px, white 15px)',
      },
      backgroundSize: {
        'grid-pattern': '20px 20px',
        'auto': 'auto',
        'cover': 'cover',
        'contain': 'contain',
        '200%': '200% 200%',
      },
      borderRadius: {
        'lt': '10px',
      },
      spacing: {
        '18': '4.5rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
