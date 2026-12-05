module.exports = {
  content: ['./webapp/src/**/*.{html,js}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'Roboto', 'sans-serif'],
      },
      colors: {
        duo: {
          nightBg: '#131F24',
          nightCard: '#202F36',
          nightBorder: '#37464F',
          nightElevated: '#273842',
          nightText: '#FFFFFF',
          nightMuted: '#94A3B8',
        },
        neo: {
          bg: '#F4F4F0',
          yellow: '#FFE600',
          blue: '#00D2FF',
          pink: '#FF5C8A',
          green: '#22C55E',
          dark: '#111111',
        },
        spotify: {
          base: '#121212',
          surface: '#181818',
          elevated: '#242424',
          highlight: '#2a2a2a',
          green: '#1DB954',
          greenHover: '#1ed760',
          textMuted: '#b3b3b3',
          border: '#282828',
        },
      },
      boxShadow: {
        'brutal-sm': '2px 2px 0 0 #000000',
        'brutal': '4px 4px 0 0 #000000',
        'brutal-lg': '6px 6px 0 0 #000000',
      },
    },
  },
  plugins: [],
};
