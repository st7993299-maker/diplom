import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

function formatBig(n) {
  if (!n || n === 0) return '—';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toFixed(2)}`;
}

function CoinRow({ coin, rank }) {
  const isPos = coin.change24h >= 0;
  return (
    <div className="flex items-center justify-between py-3 px-4 hover:bg-slate-100 dark:hover:bg-slate-700/30 rounded-lg transition-colors">
      <div className="flex items-center gap-3">
        <span className="text-slate-400 text-xs w-4 shrink-0">{rank}</span>
        {coin.image && (
          <img src={coin.image} alt={coin.name} className="w-8 h-8 rounded-full"
            onError={e => { e.target.style.display = 'none'; }} />
        )}
        <div>
          <p className="text-slate-900 dark:text-white font-medium text-sm">{coin.name}</p>
          <p className="text-slate-500 text-xs uppercase">{coin.symbol}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-slate-900 dark:text-white text-sm font-medium">
          ${coin.price.toLocaleString('en-US', { maximumFractionDigits: 4 })}
        </p>
        <span className={`text-xs font-semibold ${isPos ? 'text-emerald-400' : 'text-rose-500'}`}>
          {isPos ? '+' : ''}{coin.change24h.toFixed(2)}%
        </span>
      </div>
    </div>
  );
}

function MarketOverview({ currentUser }) {
  const { t } = useTranslation();
  const [globalData, setGlobalData] = useState(null);
  const [coins, setCoins]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchAll = async () => {
    try {
      setError(null);
      const [globalRes, coinsRes] = await Promise.all([
        fetch('https://api.coingecko.com/api/v3/global'),
        fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&price_change_percentage=24h'),
      ]);
      if (!globalRes.ok || !coinsRes.ok) throw new Error('CoinGecko API Error');
      const [globalJson, coinsJson] = await Promise.all([globalRes.json(), coinsRes.json()]);
      setGlobalData(globalJson.data);
      setCoins(coinsJson.map(c => ({
        id: c.id, name: c.name,
        symbol: c.symbol?.toUpperCase() || '',
        image: c.image || '',
        price: c.current_price || 0,
        change24h: c.price_change_percentage_24h || 0,
      })));
      setLastUpdate(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 60_000);
    return () => clearInterval(interval);
  }, []);

  const sorted24h  = [...coins].sort((a, b) => b.change24h - a.change24h);
  const topGainers = sorted24h.slice(0, 5);
  const topLosers  = sorted24h.slice(-5).reverse();

  return (
    <div className="space-y-6">

      {/* Заголовок */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('marketOverview.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {t('marketOverview.subtitle')}
            {lastUpdate && (
              <span className="ml-2 text-slate-400 dark:text-slate-500">
                · {lastUpdate.toLocaleTimeString('uk-UA')}
              </span>
            )}
          </p>
        </div>
        <button onClick={fetchAll} disabled={loading}
          className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm rounded-lg transition-colors disabled:opacity-50">
          {t('marketOverview.refresh')}
        </button>
      </div>

      {/* Помилка */}
      {error && (
        <div className="flex items-center justify-between p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-sm">
          <span>❌ {error}</span>
          <button onClick={fetchAll} className="underline">{t('marketOverview.retry')}</button>
        </div>
      )}

      {loading && coins.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">{t('marketOverview.loadingData')}</p>
          </div>
        </div>
      ) : (
        <>
          {/* Глобальні показники */}
          {globalData && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: '🌍', label: t('marketOverview.totalMarketCap'),
                  value: formatBig(globalData.total_market_cap?.usd),
                  sub: `${globalData.market_cap_change_percentage_24h_usd?.toFixed(2) ?? '—'}${t('marketOverview.per24h')}`,
                  positive: (globalData.market_cap_change_percentage_24h_usd ?? 0) >= 0,
                },
                {
                  icon: '📊', label: t('marketOverview.volume24h'),
                  value: formatBig(globalData.total_volume?.usd),
                  sub: t('marketOverview.totalVolumeSub'),
                },
                {
                  icon: '₿', label: t('marketOverview.btcDominance'),
                  value: `${globalData.market_cap_percentage?.btc?.toFixed(1) ?? '—'}%`,
                  sub: `ETH: ${globalData.market_cap_percentage?.eth?.toFixed(1) ?? '—'}%`,
                },
                {
                  icon: '🪙', label: t('marketOverview.activeCoins'),
                  value: globalData.active_cryptocurrencies?.toLocaleString('uk-UA') ?? '—',
                  sub: `${globalData.markets ?? '—'} ${t('marketOverview.exchanges')}`,
                },
              ].map((card) => (
                <div key={card.label} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{card.icon}</span>
                    <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">{card.label}</p>
                  </div>
                  <p className="text-slate-900 dark:text-white text-xl font-bold">{card.value}</p>
                  {card.sub && (
                    <p className={`text-xs mt-1 font-medium ${
                      card.positive === true ? 'text-emerald-500' :
                      card.positive === false ? 'text-rose-500' :
                      'text-slate-500 dark:text-slate-400'
                    }`}>
                      {card.sub}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Top Gainers / Top Losers */}
          {coins.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">🚀</span>
                  <h2 className="text-slate-900 dark:text-white font-semibold">
                    {t('marketOverview.topGainers')}
                    <span className="text-slate-400 font-normal text-sm ml-2">{t('marketOverview.per24hLabel')}</span>
                  </h2>
                </div>
                {topGainers.map((c, i) => <CoinRow key={c.id} coin={c} rank={i + 1} />)}
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">📉</span>
                  <h2 className="text-slate-900 dark:text-white font-semibold">
                    {t('marketOverview.topLosers')}
                    <span className="text-slate-400 font-normal text-sm ml-2">{t('marketOverview.per24hLabel')}</span>
                  </h2>
                </div>
                {topLosers.map((c, i) => <CoinRow key={c.id} coin={c} rank={i + 1} />)}
              </div>
            </div>
          )}

          {/* CTA — показуємо тільки неавторизованим */}
          {!currentUser && (
            <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-4">
              <span className="text-3xl">💡</span>
              <div className="text-center sm:text-left">
                <p className="text-indigo-800 dark:text-indigo-300 font-semibold text-sm">
                  {t('marketOverview.ctaTitle')}
                </p>
                <p className="text-indigo-600 dark:text-indigo-400 text-sm mt-0.5">
                  {t('marketOverview.ctaDesc')}
                </p>
              </div>
              <a href="/signup"
                className="shrink-0 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors text-sm">
                {t('marketOverview.ctaBtn')}
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MarketOverview;
