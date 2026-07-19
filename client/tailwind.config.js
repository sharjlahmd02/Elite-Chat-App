/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Minimal, professional, neutral palette per spec 4.1 —
        // avoids gradients/decorative colors, "internal company tool" feel.
        surface: {
          light: '#ffffff',
          DEFAULT: '#f7f7f8',
          dark: '#111214',
        },
        panel: {
          light: '#ffffff',
          dark: '#18191c',
        },
        border: {
          light: '#e5e5e7',
          dark: '#2a2b2f',
        },
        accent: {
          DEFAULT: '#3f6f5e', // muted sage-green, used sparingly for actions/links
          hover: '#365e50',
        },
        bubble: {
          sent: '#3f6f5e',
          sentDark: '#3f6f5e',
          received: '#eeeeef',
          receivedDark: '#232427',
        },
      },
    },
  },
  plugins: [],
};
