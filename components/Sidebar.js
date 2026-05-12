import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Sidebar — фіксоване бокове меню (тільки на md+ екранах).
// На мобільних відображається гамбургер-меню у Header.
function Sidebar({ currentUser }) {
  const { t } = useTranslation();

  // Структура навігаційних пунктів (з динамічними перекладами).
  // authRequired: true — пункт показується тільки авторизованим користувачам.
  const NAV_ITEMS = [
    // --- Загальна навігація ---
    { to: '/',                icon: '🏠', label: t('nav.home'),            group: t('nav.navigation') },
    { to: '/market-overview', icon: '🌍', label: t('nav.marketOverview'),  group: t('nav.navigation') },
    { to: '/market',          icon: '📈', label: t('nav.market'),          group: t('nav.navigation') },

    // --- Приватні сторінки портфеля ---
    { to: '/portfolio', icon: '💼', label: t('nav.portfolio'),  group: t('nav.portfolioGroup'), authRequired: true },
    { to: '/analytics', icon: '📊', label: t('nav.analytics'),  group: t('nav.portfolioGroup'), authRequired: true },
    { to: '/assets',    icon: '💰', label: t('nav.assets'),     group: t('nav.portfolioGroup'), authRequired: true },
    { to: '/history',   icon: '📋', label: t('nav.history'),    group: t('nav.portfolioGroup'), authRequired: true },

    // --- Акаунт ---
    { to: '/profile', icon: '👤', label: t('nav.profile'), group: t('nav.account'), authRequired: true },

    // --- Інше (публічні інформаційні сторінки) ---
    { to: '/about', icon: 'ℹ️', label: t('nav.about'), group: t('nav.other') },
    { to: '/help',  icon: '❓', label: t('nav.help'),  group: t('nav.other') },
  ];

  // Фільтруємо пункти: authRequired-пункти показуємо тільки авторизованим
  const visibleItems = NAV_ITEMS.filter(
    item => !item.authRequired || currentUser
  );

  // Унікальні групи в порядку першого входження
  const groups = [...new Set(visibleItems.map(item => item.group))];

  return (
    <aside className="hidden md:flex fixed top-0 left-0 h-full w-64 pt-16 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-40">

      {/* Прокручуваний список пунктів */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-5">
        {groups.map(group => (
          <div key={group}>
            {/* Заголовок групи */}
            <p className="px-3 mb-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {group}
            </p>
            <ul className="space-y-0.5">
              {visibleItems
                .filter(item => item.group === group)
                .map(({ to, icon, label }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={to === '/'}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-600/15 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-600/25'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-transparent'
                        }`
                      }
                    >
                      <span>{icon}</span>
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Підвал сайдбару */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-400 dark:text-slate-600 text-center">CryptoMetrics v1.9.1</p>
      </div>
    </aside>
  );
}

export default Sidebar;
