// postcss.config.js — PostCSS обробляє CSS перед тим як його побачить браузер.
// Tailwind і Autoprefixer — стандартні плагіни для CRA-проєктів.
module.exports = {
  plugins: {
    tailwindcss: {},   // генерує утиліт-класи Tailwind
    autoprefixer: {},  // автоматично додає -webkit-, -moz- префікси для сумісності
  },
};
