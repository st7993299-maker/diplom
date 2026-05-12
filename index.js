import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // підключає Tailwind CSS та глобальні стилі
// Ініціалізуємо i18n до рендеру застосунку
import './i18n';
import App from './App';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Вимірювання продуктивності (залишаємо, але не передаємо callback)
reportWebVitals();
