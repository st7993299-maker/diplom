import React, { useState, useEffect } from 'react';
import { getCoinId } from '../utils/coinMap';
import { useTranslation } from 'react-i18next';

// Assets — сторінка «Мої активи» / «My Assets»
function Assets({ currentUser, portfolio }) {
  const { t } = useTranslation();
  const [currentPrices, setCurrentPrices] = useState({});
  const [sortBy, setSortBy]               = useState('value');
  const [pricesLoading, setPricesLoading] = useState(false);

  useEffect(() => {
    if (!portfolio || portfolio.length === 0) return;
    const fetchPrices = async () => {
      setPricesLoading(true);
      try {
        const uniqueCoins = [...new Set(portfolio.map(item => item.coin))];
        const ids = uniqueCoins.map(getCoinId).join(',');
        const res  = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`);
        const data = await res.json();
        const prices = {};
        uniqueCoins.forEach(coin => { prices[coin] = data[getCoinId(coin)]?.usd || 0; });
        setCurrentPrices(prices);
      } catch (err) {
        console.error('Price fetch error:', err);
      } finally {
        setPricesLoading(false);
      }
    };
    fetchPrices();
    const interval = setInterval(fetchPrices, 60_000);
    return () => clearInterval(interval);
  }, [portfolio]);

  if (!portfolio || portfolio.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('assets.title')}</h1>
        <EmptyState message={t('assets.emptyMessage')} sub={t('assets.emptySub')} />
      </div>
    );
  }

  // Групуємо активи
  const groupedMap = portfolio.reduce((acc, item) => {
    const coin = item.coin || 'Unknown';
    if (!acc[coin]) acc[coin] = { coin, quantity: 0, totalCost: 0 };
    acc[coin].quantity  += item.quantity || 0;
    acc[coin].totalCost += (item.quantity || 0) * (item.purchasePrice || 0);
    return acc;
  }, {});

  const assets = Object.values(groupedMap)
    // Фільтруємо активи з нульовою кількістю (значить повністю продані)
    .filter(asset => asset.quantity > 0)
    .map(asset => {
      const currentPrice = currentPrices[asset.coin] || 0;
      const avgPrice     = asset.quantity > 0 ? asset.totalCost / asset.quantity : 0;
      const currentValue = asset.quantity * currentPrice;
      // PNL = (поточна ціна - середня ціна покупки) * кількість
      // Якщо поточна ціна = 0 (не завантажена) — pnl = null (не показуємо)
      const priceLoaded  = currentPrice > 0;
      const pnl          = priceLoaded ? currentValue - asset.totalCost : null;
      const pnlPercent   = (priceLoaded && asset.totalCost > 0) ? (pnl / asset.totalCost) * 100 : null;
      return { ...asset, currentPrice, avgPrice, currentValue, pnl, pnlPercent, priceLoaded };
    });

  const sorted = [...assets].sort((a, b) => {
    if (sortBy === 'pnl')      return (b.pnl ?? -Infinity) - (a.pnl ?? -Infinity);
    if (sortBy === 'quantity') return b.quantity - a.quantity;
    return b.currentValue - a.currentValue;
  });

  const totalInvested = assets.reduce((s, a) => s + a.totalCost, 0);
  const totalValue    = assets.reduce((s, a) => s + a.currentValue, 0);
  // Загальний PNL показуємо лише коли всі ціни завантажені
  const allPricesLoaded = assets.every(a => a.priceLoaded);
  const totalPnl        = allPricesLoaded ? totalValue - totalInvested : null;

  return (
    <div className="space-y-6">

      {/* Заголовок */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('assets.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {pricesLoading ? t('common.updatingPrices') : t('assets.subtitle')}
          </p>
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
        >
          <option value="value">{t('assets.sortByValue')}</option>
          <option value="pnl">{t('assets.sortByPnl')}</option>
          <option value="quantity">{t('assets.sortByQty')}</option>
        </select>
      </div>

      {/* Зведені картки */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={t('assets.invested')}     value={`$${totalInvested.toFixed(2)}`} />
        <StatCard label={t('assets.currentValue')} value={`$${totalValue.toFixed(2)}`} />
        <StatCard
          label={t('assets.totalPnl')}
          value={totalPnl !== null ? `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}` : '—'}
          positive={totalPnl !== null ? totalPnl >= 0 : undefined}
        />
      </div>

      {/* Таблиця активів */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                {[
                  t('assets.colAsset'),
                  t('assets.colQty'),
                  t('assets.colAvgPrice'),
                  t('assets.colCurrentPrice'),
                  t('assets.colInvested'),
                  t('assets.colValue'),
                  t('assets.colPnl'),
                  t('assets.colPnlPct'),
                ].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {sorted.map((asset, idx) => {
                return (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">{asset.coin}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {asset.quantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">${asset.avgPrice.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {asset.currentPrice ? `$${asset.currentPrice.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">${asset.totalCost.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">${asset.currentValue.toFixed(2)}</td>
                    <td className={`px-4 py-3 font-medium ${
                      asset.pnl === null ? 'text-slate-400 dark:text-slate-500' :
                      asset.pnl >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'
                    }`}>
                      {asset.pnl !== null ? `${asset.pnl >= 0 ? '+' : ''}$${asset.pnl.toFixed(2)}` : '—'}
                    </td>
                    <td className={`px-4 py-3 font-medium ${
                      asset.pnlPercent === null ? 'text-slate-400 dark:text-slate-500' :
                      asset.pnlPercent >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'
                    }`}>
                      {asset.pnlPercent !== null ? `${asset.pnlPercent >= 0 ? '+' : ''}${asset.pnlPercent.toFixed(2)}%` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, positive }) {
  const color = positive === undefined
    ? 'text-slate-900 dark:text-white'
    : positive ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500';
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
      <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function EmptyState({ message, sub }) {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
      <p className="text-slate-700 dark:text-slate-300 text-lg font-medium mb-1">{message}</p>
      {sub && <p className="text-slate-500 text-sm">{sub}</p>}
    </div>
  );
}

export default Assets;
