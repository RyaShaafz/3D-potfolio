/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: "#0f172a",
                accent: "#d4ad7d",
                'accent-light': "#ffd48a",
                'accent-dark': "#9f8166",
                golden: {
                    50: '#fcf4e8',
                    100: '#f5e4c8',
                    200: '#e6cead',
                    300: '#d4ad7d',
                    400: '#c4935a',
                    500: '#9f8166',
                    600: '#7a6240',
                    700: '#3a1f0b',
                },
                glass: "rgba(255, 255, 255, 0.1)",
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'gradient-golden': 'linear-gradient(135deg, #fcf4e8, #d4ad7d, #9f8166)',
            },
            animation: {
                'golden-pulse': 'goldenPulse 3s ease-in-out infinite',
                'shimmer': 'shimmer 2s linear infinite',
                'float': 'floatParticle 4s ease-in-out infinite',
            },
        },
    },
    plugins: [],
}
