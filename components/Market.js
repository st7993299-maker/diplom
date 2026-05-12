import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Форматування великих чисел ($1.2B, $350M і т.д.)
function formatBig(n) {
  if (!n || n === 0) return '—';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toFixed(2)}`;
}

// Компонент відсоткової зміни з кольором
function PctCell({ value }) {
  const num   = value ?? 0;
  const color = num >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500';
  const sign  = num >= 0 ? '+' : '';
  return <span className={`font-medium ${color}`}>{sign}{num.toFixed(2)}%</span>;
}

// Market — сторінка моніторингу ринку криптовалют.
// Отримує топ-30 монет з CoinGecko і оновлює кожну хвилину.
function Market() {
  const { t } = useTranslation();
  const [cryptos, setCryptos]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [sortBy, setSortBy]         = useState('rank');
  const [lastUpdate, setLastUpdate] = useState(null);

  // Завантаження даних з CoinGecko API (збільшено до 50 монет)
  const fetchMarket = async () => {
    try {
      setError(null);
      // per_page=30 — завантажуємо топ-30 монет
      const url = 'https://api.coingecko.com/api/v3/coins/markets' +
        '?vs_currency=usd&order=market_cap_desc&per_page=30&page=1' +
        '&price_change_percentage=1h%2C24h%2C7d';

      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Помилка API: ${res.status}`);
      const data = await res.json();

      // Зберігаємо тільки потрібні поля
      setCryptos(data.map((c, i) => ({
        rank:      i + 1,
        id:        c.id,
        name:      c.name,
        symbol:    c.symbol?.toUpperCase() || '',
        image:     c.image || '',
        price:     c.current_price || 0,
        change1h:  c.price_change_percentage_1h_in_currency || 0,
        change24h: c.price_change_percentage_24h || 0,
        change7d:  c.price_change_percentage_7d_in_currency || 0,
        marketCap: c.market_cap || 0,
        volume:    c.total_volume || 0,
      })));
      setLastUpdate(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Завантажуємо одразу і оновлюємо кожну хвилину
  useEffect(() => {
    fetchMarket();
    const interval = setInterval(fetchMarket, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Сортування таблиці
  const sorted = [...cryptos].sort((a, b) => {
    if (sortBy === 'price')     return b.price - a.price;
    if (sortBy === 'change24h') return b.change24h - a.change24h;
    if (sortBy === 'marketCap') return b.marketCap - a.marketCap;
    return a.rank - b.rank; // за замовчуванням — за рангом
  });

  const sortOptions = [
    { value: 'rank',      label: t('market.sortByRank') },
    { value: 'price',     label: t('market.sortByPrice') },
    { value: 'change24h', label: t('market.sortByChange') },
    { value: 'marketCap', label: t('market.sortByMarketCap') },
  ];

  return (
    <div className="space-y-6">

      {/* Заголовок */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('market.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {t('market.subtitle')}
            {lastUpdate && (
              <span className="ml-2 text-slate-400 dark:text-slate-500">
                · {t('market.updated')} {lastUpdate.toLocaleTimeString('uk-UA')}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            {sortOptions.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <button
            onClick={fetchMarket}
            disabled={loading}
            className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {t('market.refresh')}
          </button>
        </div>
      </div>

      {/* Помилка */}
      {error && (
        <div className="flex items-center justify-between p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-sm">
          <span>❌ {error}</span>
          <button onClick={fetchMarket} className="underline hover:text-rose-800 dark:hover:text-white">
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* Завантаження або таблиця */}
      {loading && cryptos.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">{t('market.loadingData')}</p>
          </div>
        </div>
      ) : (
        // Таблиця зі скролом — підтримує 30 рядків без проблем з лейаутом
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          <div className="overflow-x-auto overflow-y-auto max-h-[70vh]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-white dark:bg-slate-800">
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  {[
                    t('market.colRank'),
                    t('market.colName'),
                    t('market.colPrice'),
                    t('market.col1h'),
                    t('market.col24h'),
                    t('market.col7d'),
                    t('market.colMarketCap'),
                    t('market.colVolume'),
                  ].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {sorted.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 text-slate-400 font-medium">{c.rank}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {c.image && (
                          <img src={c.image} alt={c.name} className="w-7 h-7 rounded-full"
                            onError={e => { e.target.style.display = 'none'; }} />
                        )}
                        <div>
                          <p className="text-slate-900 dark:text-white font-medium">{c.name}</p>
                          <p className="text-slate-400 text-xs">{c.symbol}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">
                      ${c.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3"><PctCell value={c.change1h} /></td>
                    <td className="px-4 py-3"><PctCell value={c.change24h} /></td>
                    <td className="px-4 py-3"><PctCell value={c.change7d} /></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatBig(c.marketCap)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatBig(c.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default Market;
