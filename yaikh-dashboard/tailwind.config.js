

const { fontFamily } = require("tailwindcss/defaultTheme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // Khmer letters in Khmer OS Battambang (declared in public/index.html), everything else as before
      fontFamily: { sans: ['"Khmer OS Battambang"', ...fontFamily.sans], mono: ['"Khmer OS Battambang"', ...fontFamily.mono] },
      colors: {
        "yai-navy":   "#0A1F47",
        "yai-orange": "#F37021",
        "yai-blue":   "#1E4DAA",
        "yai-amber":  "#FFD58A",
        "yai-cream":  "#FFF1E0",
      },
    },
  },
  plugins: [],
}
