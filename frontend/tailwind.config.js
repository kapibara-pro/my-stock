/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: "#3B82F6",
        success: "#EF4444", // A-share Up
        danger: "#22C55E",  // A-share Down
        neutral: "#F59E0B",
        background: "#0F172A",
        surface: "#1E293B",
        border: "#334155",
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Display', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        'sharp': '2px',
        'default': '6px',
        'floating': '12px',
      },
      boxShadow: {
        'float': '0 4px 12px rgba(0,0,0,0.5)',
        'ai': '0 0 15px rgba(59, 130, 246, 0.2)',
      }
    },
  },
  plugins: [],
}
