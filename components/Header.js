import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Header — фіксована шапка застосунку (завжди поверх контенту, z-50).
function Header({ currentUser, onLogout, isDarkMode, onToggleTheme }) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef(null);

  // Ім'я для відображення: нікнейм або частина email до @
  const displayName = currentUser?.displayName
    || currentUser?.email?.split('@')[0]
    || t('common.profile');

  // Закриваємо мовне меню при кліку поза ним
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Перемикаємо мову і зберігаємо в localStorage
  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    setLangMenuOpen(false);
  };

  // Поточна мова для відображення у кнопці
  const currentLang = i18n.language?.startsWith('uk') ? 'uk' : 'en';
  const langLabels = { uk: 'УКР', en: 'EN' };

  // Пункти мобільного меню — публічні (для всіх)
  const publicLinks = [
    { to: '/',                label: `🏠 ${t('nav.home')}` },
    { to: '/market-overview', label: `🌍 ${t('nav.marketOverview')}` },
    { to: '/market',          label: `📈 ${t('nav.market')}` },
  ];

  // Пункти мобільного меню — тільки для авторизованих
  const privateLinks = currentUser ? [
    { to: '/portfolio', label: `💼 ${t('nav.portfolio')}` },
    { to: '/analytics', label: `📊 ${t('nav.analytics')}` },
    { to: '/assets',    label: `💰 ${t('nav.assets')}` },
    { to: '/history',   label: `📋 ${t('nav.history')}` },
  ] : [];

  // Інформаційні сторінки (Інше)
  const otherLinks = [
    { to: '/about', label: `ℹ️ ${t('nav.about')}` },
    { to: '/help',  label: `❓ ${t('nav.help')}` },
  ];

  const mobileLinks = [...publicLinks, ...privateLinks, ...otherLinks];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between h-full px-4 md:px-6">

        {/* Логотип */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
            ₿
          </div>
          <span className="text-slate-900 dark:text-white font-bold text-lg tracking-tight">
            Crypto<span className="text-indigo-500 dark:text-indigo-400">Metrics</span>
          </span>
        </Link>

        {/* Права частина */}
        <div className="flex items-center gap-2">

          {/* Вибір мови — Dropdown */}
          <div className="relative" ref={langMenuRef}>
            <button
              onClick={() => setLangMenuOpen(prev => !prev)}
              title={t('language.label')}
              className="h-9 px-2.5 flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors text-xs font-semibold"
            >
              🌐 {langLabels[currentLang]}
              {/* Стрілка вниз */}
              <svg className={`w-3 h-3 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Випадаючий список мов */}
            {langMenuOpen && (
              <div className="absolute right-0 top-11 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-50">
                {[
                  { code: 'uk', flag: '🇺🇦', label: t('language.uk') },
                  { code: 'en', flag: '🇬🇧', label: t('language.en') },
                ].map(({ code, flag, label }) => (
                  <button
                    key={code}
                    onClick={() => changeLanguage(code)}
                    className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                      currentLang === code
                        ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{flag}</span>
                    <span>{label}</span>
                    {/* Позначка активної мови */}
                    {currentLang === code && (
                      <svg className="w-4 h-4 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Перемикач теми ☀️ / 🌙 */}
          <button
            onClick={onToggleTheme}
            title={isDarkMode ? t('common.lightMode') : t('common.darkMode')}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {isDarkMode ? '☀️' : '🌙'}
          </button>

          {/* Авторизований користувач */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/profile')}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors text-sm font-medium"
              >
                <span className="text-indigo-500 dark:text-indigo-400">👤</span>
                <span>{displayName}</span>
              </button>
              <button
                onClick={onLogout}
                className="px-3 py-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-500/40 transition-colors text-sm font-medium"
              >
                {t('common.logout')}
              </button>
            </div>
          ) : (
            // Неавторизований користувач
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/login')}
                className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium"
              >
                {t('common.login')}
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors text-sm font-medium"
              >
                {t('common.signup')}
              </button>
            </div>
          )}

          {/* Кнопка мобільного меню */}
          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Мобільне меню */}
      {mobileMenuOpen && (
        <nav className="md:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-col gap-1">
          {mobileLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

export default Header;
