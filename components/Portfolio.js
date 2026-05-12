import React, { useState, useEffect, useMemo } from 'react';
import { POPULAR_CRYPTOS } from '../constants/cryptocurrencies';
import { getCoinId } from '../utils/coinMap';
import { useTranslation } from 'react-i18next';
import AddAssetModal from './AddAssetModal';
import AssetDetailsModal from './AssetDetailsModal';

function Portfolio({ currentUser, portfolio }) {
  const { t } = useTranslation();
  const [showAdd, setShowAdd]             = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [currentPrices, setCurrentPrices] = useState({});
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

  const stats = useMemo(() => {
    const coins = new Set(portfolio.map(i => i.coin));
    const totalInvested = portfolio.reduce((sum, i) => sum + (i.quantity || 0) * (i.purchasePrice || 0), 0);
    const totalCurrent  = portfolio.reduce((sum, i) => sum + (i.quantity || 0) * (currentPrices[i.coin] || 0), 0);
    const totalPnl   = totalCurrent - totalInvested;
    const pnlPercent = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
    return { totalInvested, totalCurrent, totalPnl, pnlPercent, uniqueCoins: coins.size, totalRecords: portfolio.length };
  }, [portfolio, currentPrices]);

  const assetGroups = useMemo(() => {
    const map = {};
    portfolio.forEach(item => {
      const coin = item.coin;
      if (!map[coin]) map[coin] = { coin, totalQuantity: 0, totalCost: 0, items: [] };
      map[coin].totalQuantity += item.quantity || 0;
      map[coin].totalCost    += (item.quantity || 0) * (item.purchasePrice || 0);
      map[coin].items.push(item);
    });
    // Фільтруємо монети з нульовим залишком (повністю продані)
    return Object.values(map).filter(g => g.totalQuantity > 0);
  }, [portfolio]);

  const isPnlPositive = stats.totalPnl >= 0;

  return (
    <div className="space-y-6">

      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('portfolio.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {pricesLoading ? t('common.updatingPrices') : t('portfolio.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors text-sm"
        >
          <span className="text-lg leading-none">+</span>
          {t('portfolio.addAsset')}
        </button>
      </div>

      {/* Картки статистики */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('portfolio.invested')}</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">${stats.totalInvested.toFixed(2)}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('portfolio.currentValue')}</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">${stats.totalCurrent.toFixed(2)}</p>
        </div>
        <div className={`rounded-xl p-4 border col-span-2 sm:col-span-1 ${
          isPnlPositive
            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
            : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
        }`}>
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('portfolio.pnl')}</p>
          <p className={`text-xl font-bold ${isPnlPositive ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'}`}>
            {isPnlPositive ? '+' : ''}${stats.totalPnl.toFixed(2)}
          </p>
          <p className={`text-xs font-medium mt-0.5 ${isPnlPositive ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'}`}>
            {isPnlPositive ? '+' : ''}{stats.pnlPercent.toFixed(2)}%
          </p>
        </div>
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('portfolio.uniqueCoins')}</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.uniqueCoins}</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-0.5">
            {stats.totalRecords} {t('portfolio.records')}
          </p>
        </div>
      </div>

      {/* Список активів */}
      {portfolio.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-12 text-center">
          <p className="text-4xl mb-4">💼</p>
          <p className="text-slate-700 dark:text-slate-300 text-lg font-medium mb-2">{t('portfolio.emptyTitle')}</p>
          <p className="text-slate-500 text-sm mb-6">{t('portfolio.emptyDesc')}</p>
          <button
            onClick={() => setShowAdd(true)}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors text-sm"
          >
            {t('portfolio.addFirst')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {assetGroups.map((group) => {
            const cryptoInfo   = POPULAR_CRYPTOS.find(c => c.name === group.coin);
            const avgPrice     = group.totalQuantity > 0 ? group.totalCost / group.totalQuantity : 0;
            const currentPrice = currentPrices[group.coin] || 0;
            const currentValue = group.totalQuantity * currentPrice;
            // PNL = (поточна ціна - ціна покупки) * кількість
            // Якщо ціна ще не завантажена — не показуємо PNL
            const priceLoaded  = currentPrice > 0;
            const pnl          = priceLoaded ? currentValue - group.totalCost : 0;
            const pnlPercent   = (priceLoaded && group.totalCost > 0) ? (pnl / group.totalCost) * 100 : 0;
            const isPosCard    = pnl >= 0;

            return (
              <div key={group.coin}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-colors">
                {/* Назва монети */}
                <div className="flex items-center gap-3 mb-4">
                  {cryptoInfo?.image && (
                    <img src={cryptoInfo.image} alt={group.coin} className="w-9 h-9 rounded-full"
                      onError={e => { e.target.style.display = 'none'; }} />
                  )}
                  <div>
                    <p className="text-slate-900 dark:text-white font-semibold">{group.coin}</p>
                    <p className="text-slate-400 text-xs">
                      {group.items.length} {group.items.length === 1 ? t('portfolio.record') : t('portfolio.records')}
                    </p>
                  </div>
                </div>

                {/* Числові дані */}
                <div className="space-y-1.5 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">{t('portfolio.quantity')}</span>
                    <span className="text-slate-900 dark:text-white font-medium">
                      {group.totalQuantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">{t('portfolio.avgBuyPrice')}</span>
                    <span className="text-slate-900 dark:text-white font-medium">${avgPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">{t('portfolio.currentPrice')}</span>
                    <span className="text-slate-900 dark:text-white font-medium">
                      {currentPrice ? `$${currentPrice.toFixed(2)}` : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">{t('portfolio.spent')}</span>
                    <span className="text-slate-900 dark:text-white font-medium">${group.totalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-700">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{t('portfolio.pnl')}</span>
                    {priceLoaded ? (
                      <span className={`font-bold ${isPosCard ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'}`}>
                        {isPosCard ? '+' : ''}${pnl.toFixed(2)}
                        <span className="text-xs ml-1 font-medium">
                          ({isPosCard ? '+' : ''}{pnlPercent.toFixed(2)}%)
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500 text-sm">—</span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setSelectedGroup(group)}
                  className="w-full py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors"
                >
                  {t('portfolio.details')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Модальні вікна */}
      {showAdd && <AddAssetModal currentUser={currentUser} onClose={() => setShowAdd(false)} />}
      {selectedGroup && (
        <AssetDetailsModal
          assetGroup={selectedGroup}
          currentUser={currentUser}
          currentPrice={currentPrices[selectedGroup.coin] || 0}
          onClose={() => setSelectedGroup(null)}
        />
      )}
    </div>
  );
}

export default Portfolio;
