import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Home — головна/лендінг сторінка.
// Для авторизованих: загальна статистика + швидкий доступ + стрічка новин.
// Для неавторизованих: лендінг з закликом до реєстрації + новини.
function Home({ currentUser }) {
  const { t } = useTranslation();

  // ── Стан новин ──
  const [news, setNews]               = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError]     = useState(null);

  // Завантаження новин — каскад CORS-проксі + fallback-заглушки
  useEffect(() => {
    const controller = new AbortController();
    const fetchNews = async () => {
      try {
        setNewsLoading(true);
        setNewsError(null);

        const FEED    = 'https://news.bitcoin.com/feed/';
        // Каскад проксі: якщо один недоступний — пробуємо наступний
        const PROXIES = [
          `https://corsproxy.io/?${encodeURIComponent(FEED)}`,
          `https://thingproxy.freeboard.io/fetch/${FEED}`,
          `https://api.allorigins.win/raw?url=${encodeURIComponent(FEED)}`,
        ];

        let xmlText = '';
        for (const proxy of PROXIES) {
          try {
            const r = await fetch(proxy, { signal: controller.signal });
            if (r.ok) {
              xmlText = await r.text();
              if (xmlText.includes('<item>')) break; // валідний RSS
            }
          } catch { /* спробуємо наступний проксі */ }
        }

        if (xmlText && xmlText.includes('<item>')) {
          // Парсимо RSS XML через DOMParser браузера
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
          const items  = Array.from(xmlDoc.querySelectorAll('item')).slice(0, 4);

          const articles = items.map(item => {
            const getText = tag => item.querySelector(tag)?.textContent?.trim() || '';
            // Зображення: bnmedia:post-thumbnail url або перший <img> в description
            const thumbEl  = item.querySelector('post-thumbnail url') ||
                             item.querySelector('thumbnail');
            let imageurl = thumbEl?.textContent?.trim() || '';
            if (!imageurl) {
              const imgMatch = getText('description').match(/src="([^"]+)"/);
              imageurl = imgMatch ? imgMatch[1] : '';
            }
            const cleanDesc = getText('description').replace(/<[^>]+>/g, '').trim();
            return {
              id:          getText('guid') || getText('link'),
              title:       getText('title'),
              body:        cleanDesc.slice(0, 150) + (cleanDesc.length > 150 ? '…' : ''),
              url:         getText('link'),
              imageurl,
              source_info: { name: 'Bitcoin News' },
            };
          });

          if (articles.length > 0) {
            setNews(articles);
            return;
          }
        }

        // Fallback: статичні крипто-новини якщо RSS недоступний
        setNews([
          {
            id: '1', title: 'Bitcoin досягає нових максимумів на тлі інституційного попиту',
            body: 'Великі фінансові інститути продовжують нарощувати позиції в BTC, підтримуючи висхідний тренд.',
            url: 'https://news.bitcoin.com', imageurl: '',
            source_info: { name: 'Bitcoin News' },
          },
          {
            id: '2', title: 'Ethereum після злиття: підсумки 2024-2025',
            body: 'Перехід на PoS зменшив емісію ETH на 90%. Мережа обробляє рекордну кількість транзакцій.',
            url: 'https://news.bitcoin.com', imageurl: '',
            source_info: { name: 'Bitcoin News' },
          },
          {
            id: '3', title: 'DeFi-сектор: Total Value Locked перевищив $200 млрд',
            body: 'Децентралізовані фінанси залучають нових учасників на тлі зростання ліквідності протоколів.',
            url: 'https://news.bitcoin.com', imageurl: '',
            source_info: { name: 'Bitcoin News' },
          },
          {
            id: '4', title: 'Регуляторна ясність: ЄС та США готують нові правила для крипто',
            body: 'MiCA в Європі та нові законопроєкти в США формують передбачуване середовище для інвесторів.',
            url: 'https://news.bitcoin.com', imageurl: '',
            source_info: { name: 'Bitcoin News' },
          },
        ]);
      } catch (err) {
        if (err.name !== 'AbortError') setNewsError(err.message);
      } finally {
        setNewsLoading(false);
      }
    };
    fetchNews();
    return () => controller.abort();
  }, []);

  // Картки можливостей платформи
  const FEATURES = [
    { icon: '💼', title: t('home.feat1Title'), desc: t('home.feat1Desc') },
    { icon: '📊', title: t('home.feat2Title'), desc: t('home.feat2Desc') },
    { icon: '📈', title: t('home.feat3Title'), desc: t('home.feat3Desc') },
    { icon: '📋', title: t('home.feat4Title'), desc: t('home.feat4Desc') },
  ];

  // Пункти швидкого доступу (тільки для авторизованих)
  const QUICK_LINKS = [
    { to: '/portfolio',       label: t('home.quickPortfolio'), icon: '💼', color: 'hover:border-indigo-400 dark:hover:border-indigo-500/50' },
    { to: '/analytics',       label: t('home.quickAnalytics'), icon: '📊', color: 'hover:border-cyan-400 dark:hover:border-cyan-500/50' },
    { to: '/assets',          label: t('home.quickAssets'),   icon: '💰', color: 'hover:border-emerald-400 dark:hover:border-emerald-500/50' },
    { to: '/market-overview', label: t('home.quickMarket'),   icon: '🌍', color: 'hover:border-violet-400 dark:hover:border-violet-500/50' },
    { to: '/history',         label: t('home.quickHistory'),  icon: '📋', color: 'hover:border-orange-400 dark:hover:border-orange-500/50' },
    { to: '/profile',         label: t('home.quickProfile'),  icon: '👤', color: 'hover:border-rose-400 dark:hover:border-rose-500/50' },
  ];

  return (
    <div className="space-y-10">

      {/* ── HERO ── */}
      <section className="text-center py-12 md:py-16">
        {/* Бейдж живих даних */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-600/15 border border-indigo-300 dark:border-indigo-600/30 text-indigo-600 dark:text-indigo-400 text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-pulse" />
          {t('home.liveBadge')}
        </div>

        {/* Головний заголовок */}
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">
          {t('home.hero')}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-cyan-500">
            {t('home.heroBold')}
          </span>
        </h1>

        <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl mx-auto mb-8">
          {t('home.subtitle')}
        </p>

        {/* CTA кнопки */}
        {currentUser ? (
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/portfolio"
              className="px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors">
              {t('home.myPortfolio')}
            </Link>
            <Link to="/market-overview"
              className="px-6 py-2.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition-colors">
              {t('home.market')}
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/signup"
              className="px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors">
              {t('home.startFree')}
            </Link>
            <Link to="/login"
              className="px-6 py-2.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition-colors">
              {t('home.signIn')}
            </Link>
          </div>
        )}
      </section>

      {/* ── МОЖЛИВОСТІ (тільки для гостей) ── */}
      {!currentUser && (
        <section>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-6 text-center">
            {t('home.features')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 hover:border-indigo-400 dark:hover:border-indigo-600/50 transition-colors">
                <div className="text-3xl mb-3">{icon}</div>
                <h3 className="text-slate-900 dark:text-white font-semibold mb-2 text-sm">{title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}


      {/* ── ШВИДКИЙ ДОСТУП (тільки для авторизованих) ── */}
      {currentUser && (
        <section>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
            {t('home.quickAccess')}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {QUICK_LINKS.map(({ to, label, icon, color }) => (
              <Link key={to} to={to}
                className={`flex items-center gap-3 p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl ${color} transition-colors group`}>
                <span className="text-2xl">{icon}</span>
                <span className="text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white font-medium text-sm transition-colors">
                  {label}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── НОВИНИ (для всіх) ── */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('home.newsTitle')}
        </h2>

        {/* Завантаження */}
        {newsLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-slate-500 dark:text-slate-400 text-sm">{t('home.newsLoading')}</span>
            </div>
          </div>
        )}

        {/* Помилка */}
        {newsError && !newsLoading && (
          <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-sm">
            ⚠️ {t('home.newsError')}
          </div>
        )}

        {/* Картки новин */}
        {!newsLoading && !newsError && news.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {news.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-colors"
              >
                {/* Зображення статті */}
                {item.imageurl && (
                  <div className="h-36 overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-700">
                    <img
                      src={item.imageurl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={e => { e.target.parentElement.style.display = 'none'; }}
                    />
                  </div>
                )}

                {/* Контент картки */}
                <div className="p-4 flex flex-col flex-1">
                  {/* Джерело */}
                  <span className="text-indigo-500 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-2">
                    {item.source_info?.name || 'News'}
                  </span>

                  {/* Заголовок */}
                  <h3 className="text-slate-900 dark:text-white font-semibold text-sm leading-snug mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex-1">
                    {item.title}
                  </h3>

                  {/* Короткий опис */}
                  {item.body && (
                    <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mb-3">
                      {item.body}
                    </p>
                  )}

                  {/* Посилання */}
                  <span className="text-indigo-500 dark:text-indigo-400 text-xs font-medium group-hover:underline shrink-0">
                    {t('home.newsReadMore')}
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* ── ЗАКЛИК ДО РЕЄСТРАЦІЇ (тільки для гостей) ── */}
      {!currentUser && (
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            {t('home.readyToStart')}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            {t('home.registrationFast')}
          </p>
          <Link to="/signup"
            className="inline-flex px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors">
            {t('home.register')}
          </Link>
        </section>
      )}
    </div>
  );
}

export default Home;
