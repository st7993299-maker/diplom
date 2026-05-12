import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { getCoinId } from '../utils/coinMap';
import { useTranslation } from 'react-i18next';

function History({ currentUser }) {
  const { t } = useTranslation();
  const [selectedCoin, setSelectedCoin]         = useState('all');
  const [allTransactions, setAllTransactions]   = useState([]);
  const [currentPrice, setCurrentPrice]         = useState(0);

  // Підписка на транзакції в реальному часі
  useEffect(() => {
    if (!currentUser) { setAllTransactions([]); return; }
    const q = query(collection(db, 'transactions'), where('userId', '==', currentUser.uid));
    const unsub = onSnapshot(q, snap => {
      setAllTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [currentUser]);

  // Унікальні монети для дропдауну
  const uniqueCoins = useMemo(() => {
    const names = [...new Set(allTransactions.map(t => t.coin).filter(Boolean))];
    return names.sort();
  }, [allTransactions]);

  // Поточна ціна для вибраної монети
  useEffect(() => {
    if (selectedCoin === 'all') { setCurrentPrice(0); return; }
    const fetchPrice = async () => {
      try {
        const coinId = getCoinId(selectedCoin);
        const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd`);
        const data = await res.json();
        setCurrentPrice(data[coinId]?.usd || 0);
      } catch { /* ignore */ }
    };
    fetchPrice();
    const interval = setInterval(fetchPrice, 60_000);
    return () => clearInterval(interval);
  }, [selectedCoin]);

  // Відфільтровані та відсортовані транзакції
  const filteredTx = useMemo(() => {
    const base = selectedCoin === 'all'
      ? allTransactions
      : allTransactions.filter(tx => tx.coin === selectedCoin);
    return [...base].sort((a, b) => {
      const da = a.timestamp?.toDate?.() || new Date(a.timestamp || 0);
      const db_ = b.timestamp?.toDate?.() || new Date(b.timestamp || 0);
      return db_ - da;
    });
  }, [allTransactions, selectedCoin]);

  // PNL для конкретної монети
  const profitStats = useMemo(() => {
    if (selectedCoin === 'all') return null;
    let totalBought = 0, totalQtyBought = 0, totalSoldValue = 0, totalQtySold = 0;
    filteredTx.filter(tx => tx.type === 'buy').forEach(tx => {
      totalBought    += (tx.quantity || 0) * (tx.price || 0);
      totalQtyBought += tx.quantity || 0;
    });
    const avgBuyPrice = totalQtyBought > 0 ? totalBought / totalQtyBought : 0;
    filteredTx.filter(tx => tx.type === 'sell').forEach(tx => {
      totalSoldValue += (tx.quantity || 0) * (tx.salePrice || 0);
      totalQtySold   += tx.quantity || 0;
    });
    const soldCost      = totalQtySold * avgBuyPrice;
    const soldProfit    = totalSoldValue - soldCost;
    const remainingQty  = totalQtyBought - totalQtySold;
    const holdingValue  = remainingQty * currentPrice;
    const holdingCost   = remainingQty * avgBuyPrice;
    const holdingProfit = holdingValue - holdingCost;
    const totalProfit   = soldProfit + holdingProfit;
    const totalProfitPct = totalBought > 0 ? (totalProfit / totalBought * 100) : 0;
    return { totalBought, totalQtyBought, totalSoldValue, totalQtySold, soldProfit,
             remainingQty, holdingValue, holdingProfit, totalProfit, totalProfitPct };
  }, [filteredTx, currentPrice, selectedCoin]);

  // Загальна статистика для "всі монети"
  const globalStats = useMemo(() => {
    if (selectedCoin !== 'all') return null;
    const totalBuys  = allTransactions.filter(tx => tx.type === 'buy').length;
    const totalSells = allTransactions.filter(tx => tx.type === 'sell').length;
    const totalSpent = allTransactions
      .filter(tx => tx.type === 'buy')
      .reduce((s, tx) => s + (tx.quantity || 0) * (tx.price || 0), 0);
    const totalReceived = allTransactions
      .filter(tx => tx.type === 'sell')
      .reduce((s, tx) => s + (tx.quantity || 0) * (tx.salePrice || 0), 0);
    return { totalBuys, totalSells, totalSpent, totalReceived };
  }, [allTransactions, selectedCoin]);

  return (
    <div className="space-y-6">

      {/* Заголовок */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('history.title')}</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{t('history.subtitle')}</p>
      </div>

      {/* Фільтр по монеті */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <label htmlFor="coin-filter" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t('history.filterLabel')}
            </label>
            <select
              id="coin-filter"
              value={selectedCoin}
              onChange={e => setSelectedCoin(e.target.value)}
              className="w-full sm:w-72 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="all">{t('history.allCoins')} ({allTransactions.length} {t('common.operations')})</option>
              {uniqueCoins.map(coin => {
                const count = allTransactions.filter(tx => tx.coin === coin).length;
                return <option key={coin} value={coin}>{coin} ({count})</option>;
              })}
            </select>
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 shrink-0">
            {t('history.shown')} <span className="font-semibold text-slate-900 dark:text-white">{filteredTx.length}</span> {t('common.operations')}
          </div>
        </div>
      </div>

      {/* Загальна статистика */}
      {globalStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label={t('history.totalBuys')}     value={globalStats.totalBuys} />
          <StatCard label={t('history.totalSells')}    value={globalStats.totalSells} />
          <StatCard label={t('history.totalSpent')}    value={`$${globalStats.totalSpent.toFixed(2)}`} />
          <StatCard label={t('history.totalReceived')} value={`$${globalStats.totalReceived.toFixed(2)}`} />
        </div>
      )}

      {/* PNL-картки для монети */}
      {profitStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label={t('history.statSpent')}        value={`$${profitStats.totalBought.toFixed(2)}`} />
          <StatCard label={t('history.statRemaining')}    value={profitStats.remainingQty.toLocaleString('uk-UA', { maximumFractionDigits: 8 })} />
          <StatCard label={t('history.statCurrentValue')} value={`$${profitStats.holdingValue.toFixed(2)}`} />
          <StatCard
            label={t('history.statProfit')}
            value={`${profitStats.totalProfit >= 0 ? '+' : ''}$${profitStats.totalProfit.toFixed(2)}`}
            sub={`(${profitStats.totalProfitPct >= 0 ? '+' : ''}${profitStats.totalProfitPct.toFixed(2)}%)`}
            positive={profitStats.totalProfit >= 0}
          />
        </div>
      )}

      {/* Список транзакцій */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {selectedCoin === 'all'
              ? `${t('history.allOps')} (${filteredTx.length})`
              : `${t('history.opsFor')} ${selectedCoin} (${filteredTx.length})`}
          </h2>
        </div>

        {filteredTx.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-3xl mb-3">📋</p>
            <p className="text-slate-400 dark:text-slate-500">
              {allTransactions.length === 0
                ? t('history.noOpsYet')
                : `${t('history.noOpsFor')} ${selectedCoin}`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {filteredTx.map((tx, i) => {
              const isBuy  = tx.type === 'buy';
              const price  = isBuy ? (tx.price || 0) : (tx.salePrice || 0);
              const total  = (tx.quantity || 0) * price;
              const date   = new Date(tx.timestamp?.toDate?.() || tx.timestamp || 0)
                .toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
              const time   = new Date(tx.timestamp?.toDate?.() || tx.timestamp || 0)
                .toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
              const txPnl    = (isBuy && selectedCoin !== 'all' && currentPrice > 0)
                ? (tx.quantity || 0) * (currentPrice - price) : null;
              const txPnlPct = (txPnl !== null && price > 0)
                ? ((currentPrice - price) / price * 100) : null;

              return (
                <div key={tx.id || i}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      isBuy
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400'
                    }`}>
                      {isBuy ? t('history.buy') : t('history.sell')}
                    </span>
                    {selectedCoin === 'all' && tx.coin && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium">
                        {tx.coin}
                      </span>
                    )}
                    <span className="text-slate-400 text-xs">{date} {time}</span>
                    {tx.reason && <span className="text-slate-400 dark:text-slate-600 text-xs">· {tx.reason}</span>}
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('history.qty')} <span className="text-slate-900 dark:text-white">
                        {tx.quantity?.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}
                      </span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('history.price')} <span className="text-slate-900 dark:text-white">${price.toFixed(2)}</span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('history.total')} <span className={`font-medium ${isBuy ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        ${total.toFixed(2)}
                      </span>
                    </span>
                    {txPnl !== null && (
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('history.pnl')} <span className={`font-medium ${txPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'}`}>
                          {txPnl >= 0 ? '+' : ''}${txPnl.toFixed(2)}
                          {txPnlPct !== null && ` (${txPnlPct >= 0 ? '+' : ''}${txPnlPct.toFixed(2)}%)`}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, positive }) {
  const color = positive === undefined
    ? 'text-slate-900 dark:text-white'
    : positive ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500';
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
      <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      {sub && <p className={`text-xs ${color} opacity-80`}>{sub}</p>}
    </div>
  );
}

export default History;
