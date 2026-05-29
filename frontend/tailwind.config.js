/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Branding (tomado del logo / favicon del sitio)
        'imperio-azul': '#343E93',
        'imperio-azul-oscuro': '#0D2240',
        'imperio-amarillo': '#F9B836',
        'imperio-gris': '#F6F7FB',
        'imperio-texto': '#0B1220',
      },
      fontFamily: {
        'sans': ['Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
