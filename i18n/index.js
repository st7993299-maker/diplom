// Налаштування бібліотеки i18next для багатомовності
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Імпортуємо словники перекладів
import uk from './locales/uk.json';
import en from './locales/en.json';

i18n
  // Автоматичне визначення мови браузера
  .use(LanguageDetector)
  // Підключаємо react-i18next
  .use(initReactI18next)
  .init({
    // Доступні ресурси перекладів
    resources: {
      uk: { translation: uk },
      en: { translation: en },
    },
    // Мова за замовчуванням — українська
    fallbackLng: 'uk',
    lng: 'uk',
    // Параметри визначення мови
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'i18nextLng',
      cacheUserLanguage: true,
    },
    interpolation: {
      // React вже екранує XSS
      escapeValue: false,
    },
  });

export default i18n;
