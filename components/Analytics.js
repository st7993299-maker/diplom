import React, { useState, useEffect } from 'react';
import { Pie, Doughnut, Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { getCoinId } from '../utils/coinMap';
import { useTranslation } from 'react-i18next';
import { db } from '../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import AiAdvisor from './AiAdvisor';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler
);

const CHART_COLORS = [
  '#6366f1','#4ade80','#22d3ee','#f472b6',
  '#a78bfa','#fb923c','#34d399','#e879f9',
];

// Категорії монет — розширений маппер для діаграми диверсифікації
const COIN_CATEGORIES = {
  // Layer 1 / Store of Value
  'Bitcoin': 'layer1', 'Litecoin': 'layer1', 'Bitcoin Cash': 'layer1',
  // Layer 1 / Smart Contracts
  'Ethereum': 'layer1sc', 'Solana': 'layer1sc', 'Cardano': 'layer1sc',
  'Avalanche': 'layer1sc', 'Polkadot': 'layer1sc', 'NEAR Protocol': 'layer1sc',
  'Aptos': 'layer1sc', 'Sui': 'layer1sc', 'Algorand': 'layer1sc',
  'TRON': 'layer1sc', 'XRP': 'layer1sc', 'Ethereum Classic': 'layer1sc',
  'Cosmos': 'layer1sc', 'Stellar': 'layer1sc',
  // Stablecoins
  'Tether': 'stablecoin', 'USD Coin': 'stablecoin', 'Dai': 'stablecoin',
  'Binance USD': 'stablecoin', 'TrueUSD': 'stablecoin', 'USDD': 'stablecoin',
  // DeFi
  'Uniswap': 'defi', 'Chainlink': 'defi', 'Aave': 'defi',
  'Compound': 'defi', 'Curve DAO Token': 'defi', 'Maker': 'defi',
  'SushiSwap': 'defi', 'PancakeSwap': 'defi', 'dYdX': 'defi',
  // Memecoins
  'Dogecoin': 'memecoin', 'Shiba Inu': 'memecoin', 'Pepe': 'memecoin',
  'Floki': 'memecoin', 'Bonk': 'memecoin', 'dogwifhat': 'memecoin',
  // Infrastructure / L2
  'Arbitrum': 'infrastructure', 'Optimism': 'infrastructure',
  'Polygon': 'infrastructure', 'BNB': 'infrastructure',
  'Filecoin': 'infrastructure', 'VeChain': 'infrastructure',
  'Monero': 'infrastructure', 'Zcash': 'infrastructure',
};

// Ризик-скор монет від 1 до 100 (нижче — безпечніше)
const COIN_RISK = {
  'Bitcoin': 18, 'Ethereum': 24, 'Tether': 4, 'USD Coin': 4,
  'BNB': 35, 'Solana': 45, 'XRP': 38, 'Dogecoin': 80,
  'Cardano': 50, 'TRON': 55, 'Avalanche': 58, 'Polkadot': 52,
  'Chainlink': 50, 'Litecoin': 33, 'Stellar': 44, 'Monero': 60,
  'Uniswap': 62, 'Cosmos': 58, 'Ethereum Classic': 55, 'Algorand': 60,
  'VeChain': 68, 'Filecoin': 72, 'NEAR Protocol': 58, 'Aptos': 68,
  'Arbitrum': 58, 'Optimism': 58,
};

// Кореляція монет з Bitcoin (0–1), на основі середньо-річних показників
const BTC_CORRELATION = {
  'Bitcoin': 1.00, 'Ethereum': 0.87, 'BNB': 0.78, 'Solana': 0.72,
  'XRP': 0.68, 'Dogecoin': 0.65, 'Cardano': 0.70, 'TRON': 0.60,
  'Avalanche': 0.73, 'Polkadot': 0.75, 'Chainlink': 0.68,
  'Litecoin': 0.80, 'Stellar': 0.65, 'Monero': 0.62, 'Uniswap': 0.65,
  'Cosmos': 0.67, 'Ethereum Classic': 0.72, 'Algorand': 0.63,
  'VeChain': 0.58, 'Filecoin': 0.60, 'NEAR Protocol': 0.68,
  'Aptos': 0.65, 'Arbitrum': 0.72, 'Optimism': 0.72,
  'Tether': 0.02, 'USD Coin': 0.02,
};

// Кольори для категорій (спрощений набір)
const CATEGORY_COLORS = {
  layer1:         '#f59e0b',
  layer1sc:       '#6366f1',
  stablecoin:     '#4ade80',
  memecoin:       '#f472b6',
  altcoins:       '#22d3ee',
};

function makePlugins(isDark) {
  const text    = isDark ? '#94a3b8' : '#64748b';
  const bgColor = isDark ? '#0f172a' : '#f8fafc';
  const border  = isDark ? '#334155' : '#e2e8f0';
  return {
    legend: { position: 'bottom', labels: { color: text, font: { size: 12 }, padding: 14 } },
    tooltip: { backgroundColor: bgColor, titleColor: isDark ? '#e2e8f0' : '#1e293b',
      bodyColor: text, borderColor: border, borderWidth: 1, padding: 10 },
  };
}

async function fetchCurrentPrices(coins) {
  try {
    const ids = coins.map(getCoinId).join(',');
    const res  = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    const prices = {};
    coins.forEach(coin => { prices[coin] = data[getCoinId(coin)]?.usd || 0; });
    return prices;
  } catch { return null; }
}

function Analytics({ currentUser, portfolio }) {
  const { t, i18n } = useTranslation();
  const [stats, setStats]               = useState(null);
  const [extraStats, setExtraStats]     = useState(null);
  const [pieData, setPieData]           = useState(null);
  const [doughnutData, setDoughnutData] = useState(null);
  const [barData, setBarData]           = useState(null);
  const [lineData, setLineData]         = useState(null);
  const [coinStats, setCoinStats]       = useState({});
  const [loading, setLoading]           = useState(false);
  // ── Стани нових аналітичних блоків ───────────────────────────────────────
  const [riskData, setRiskData]         = useState(null);
  const [categoryData, setCategoryData] = useState(null);
  const [correlationData, setCorrelation] = useState([]);
  // ── All-Time Stats (з Firestore transactions) ─────────────────────────────
  const [allTimeStats, setAllTimeStats] = useState(null);
  // ── Дані для AiAdvisor ────────────────────────────────────────────────────
  const [portfolioSummary, setPortfolioSummary] = useState('');

  // Реактивне відстеження теми через MutationObserver
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // ── Завантаження All-Time Stats з transactions ────────────────────────────
  useEffect(() => {
    if (!currentUser) return;
    const fetch_ = async () => {
      try {
        const q    = query(collection(db, 'transactions'), where('userId', '==', currentUser.uid));
        const snap = await getDocs(q);
        const txs  = snap.docs.map(d => d.data());
        // Загальний обсяг інвестицій
        const totalInvested = txs
          .filter(tx => tx.type === 'buy')
          .reduce((s, tx) => s + (tx.quantity||0)*(tx.price||0), 0);
        // Середня ціна по монеті для розрахунку realizedPnl
        const buyMap = {};
        txs.filter(tx => tx.type==='buy').forEach(tx => {
          const c = tx.coin;
          if (!buyMap[c]) buyMap[c] = { qty:0, cost:0 };
          buyMap[c].qty  += tx.quantity||0;
          buyMap[c].cost += (tx.quantity||0)*(tx.price||0);
        });
        let realizedPnl = 0;
        txs.filter(tx => tx.type==='sell').forEach(tx => {
          const avg = buyMap[tx.coin]?.qty > 0 ? buyMap[tx.coin].cost/buyMap[tx.coin].qty : 0;
          realizedPnl += ((tx.salePrice||0) - avg) * (tx.quantity||0);
        });
        setAllTimeStats({ totalInvested, realizedPnl });
      } catch(e) { console.error('allTimeStats:', e); }
    };
    fetch_();
  }, [currentUser]);

  useEffect(() => {
    if (!portfolio || portfolio.length === 0) return;

    const build = async () => {
      setLoading(true);

      const grouped = portfolio.reduce((acc, item) => {
        const coin = item.coin || 'Unknown';
        if (!acc[coin]) acc[coin] = { quantity: 0, invested: 0, transactions: [] };
        acc[coin].quantity    += Number(item.quantity) || 0;
        acc[coin].invested    += (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0);
        acc[coin].transactions.push(item);
        return acc;
      }, {});

      const coins = Object.keys(grouped);
      let prices = await fetchCurrentPrices(coins);
      if (!prices) {
        prices = {};
        coins.forEach(coin => {
          prices[coin] = grouped[coin].quantity > 0
            ? grouped[coin].invested / grouped[coin].quantity : 0;
        });
      }

      const cs = {};
      coins.forEach(coin => {
        const { quantity, invested } = grouped[coin];
        const current = quantity * (prices[coin] || 0);
        const pnl     = current - invested;
        const pnlPct  = invested > 0 ? (pnl / invested * 100) : 0;
        cs[coin]      = { invested, current, pnl, pnlPct, quantity };
      });
      setCoinStats(cs);

      const totalInvested = coins.reduce((s, c) => s + cs[c].invested, 0);
      const totalCurrent  = coins.reduce((s, c) => s + cs[c].current, 0);
      const totalPnl      = totalCurrent - totalInvested;
      const pnlPercent    = totalInvested > 0 ? (totalPnl / totalInvested * 100).toFixed(2) : '0.00';
      const avgChange     = totalInvested > 0
        ? coins.reduce((s, c) => s + (cs[c].pnlPct * cs[c].invested), 0) / totalInvested : 0;

      // Total ROI (%)
      const totalRoi = totalInvested > 0
        ? ((totalCurrent - totalInvested) / totalInvested * 100).toFixed(2)
        : '0.00';

      // Dominance — coin with largest share of current portfolio value
      let dominanceCoin = null;
      let dominancePct  = 0;
      if (totalCurrent > 0) {
        const topEntry = coins.reduce(
          (best, c) => cs[c].current > best.val ? { coin: c, val: cs[c].current } : best,
          { coin: null, val: -Infinity }
        );
        if (topEntry.coin) {
          dominanceCoin = topEntry.coin;
          dominancePct  = (cs[topEntry.coin].current / totalCurrent * 100).toFixed(1);
        }
      }

      setStats({
        totalInvested: totalInvested.toFixed(2),
        totalCurrent:  totalCurrent.toFixed(2),
        totalPnl:      totalPnl.toFixed(2),
        pnlPercent,
        avgChange:     avgChange.toFixed(2),
      });

      setExtraStats({ totalRoi, dominanceCoin, dominancePct });

      setPieData({
        labels: coins,
        datasets: [{ data: coins.map(c => parseFloat(cs[c].current.toFixed(2))),
          backgroundColor: CHART_COLORS.slice(0, coins.length),
          borderColor: isDark ? '#0f172a' : '#fff', borderWidth: 2 }],
      });

      setDoughnutData({
        labels: coins,
        datasets: [{ data: coins.map(c => parseFloat(cs[c].invested.toFixed(2))),
          backgroundColor: CHART_COLORS.slice(0, coins.length),
          borderColor: isDark ? '#0f172a' : '#fff', borderWidth: 2 }],
      });

      // BAR — labels from i18n
      setBarData({
        labels: coins,
        datasets: [
          { label: t('analytics.barLabelInvested'), data: coins.map(c => parseFloat(cs[c].invested.toFixed(2))),
            backgroundColor: '#6366f1', borderRadius: 4 },
          { label: t('analytics.barLabelCurrent'), data: coins.map(c => parseFloat(cs[c].current.toFixed(2))),
            backgroundColor: '#4ade80', borderRadius: 4 },
        ],
      });

      // LINE — cumulative invested over time
      const txDates = portfolio
        .map(item => {
          const ts = item.savedAt || item.purchaseDate;
          if (!ts) return null;
          const d = ts?.toDate ? ts.toDate() : new Date(ts);
          return { date: d, value: (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0) };
        })
        .filter(Boolean)
        .sort((a, b) => a.date - b.date);

      if (txDates.length > 0) {
        let cumulative = 0;
        const labels = [], values = [];
        txDates.forEach(({ date, value }) => {
          cumulative += value;
          labels.push(date.toLocaleDateString('uk-UA', { day: '2-digit', month: 'short' }));
          values.push(parseFloat(cumulative.toFixed(2)));
        });
        setLineData({
          labels,
          datasets: [{
            label: t('analytics.lineLabel'),
            data: values,
            borderColor: '#6366f1',
            backgroundColor: isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.08)',
            borderWidth: 2, pointRadius: 4, pointBackgroundColor: '#6366f1',
            tension: 0.35, fill: true,
          }],
        });
      }

      // ─�      // ── Диверсифікація за категоріями (за поточною вартістю USD) ──
      // Якщо current=0 (ціни не завантажились) — використовуємо invested як фолбек
      const catMap = {};
      coins.forEach(c => {
        let cat  = COIN_CATEGORIES[c] || 'altcoins';
        if (['defi', 'infrastructure', 'other'].includes(cat)) {
          cat = 'altcoins';
        }
        const val  = cs[c].current > 0 ? cs[c].current : cs[c].invested; // фолбек
        catMap[cat] = (catMap[cat] || 0) + val;
      });
      const catTotal  = Object.values(catMap).reduce((s, v) => s + v, 0) || 1;
      const catLabels = {
        layer1: t('analytics.categories.layer1'),
        layer1sc: t('analytics.categories.layer1sc'),
        stablecoin: t('analytics.categories.stablecoin'),
        memecoin: t('analytics.categories.memecoin'),
        altcoins: t('analytics.categories.altcoins'),
      };
      const catEntries = Object.entries(catMap)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]); // сорт за сумою
      setCategoryData({
        chartData: {
          labels: catEntries.map(([k]) => catLabels[k] || k),
          datasets: [{
            data:            catEntries.map(([, v]) => parseFloat(v.toFixed(2))),
            backgroundColor: catEntries.map(([k]) => CATEGORY_COLORS[k] || '#94a3b8'),
            borderColor:     isDark ? '#1e293b' : '#ffffff',
            borderWidth:     3,
            hoverBorderWidth: 4,
            hoverOffset:     8,
          }],
        },
        breakdown: catEntries.map(([k, v]) => ({
          cat:   catLabels[k] || k,
          value: v,
          pct:   ((v / catTotal) * 100).toFixed(1),
          color: CATEGORY_COLORS[k] || '#94a3b8',
        })),
      });

      // ── Формуємо summary для AiAdvisor ──────────────────────────────────
      const summaryLines = [
        `Total invested: $${totalInvested.toFixed(2)}`,
        `Current value: $${totalCurrent.toFixed(2)}`,
        `PNL: ${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)} (${pnlPercent}%)`,
        `Risk score: ${Math.round(coins.reduce((s,c) => s + (cs[c].current/totalCurrent)*(COIN_RISK[c]||65), 0))}/100`,
        `Coins: ${coins.map(c => `${c} (${((cs[c].current/totalCurrent)*100).toFixed(1)}%)`).join(', ')}`,
      ];
      // ── Risk Score Calculation ──
      const totalVal = totalCurrent > 0 ? totalCurrent : (totalInvested || 1);
      const weightedRisk = coins.reduce((s, c) => {
        const share = totalVal > 0 ? cs[c].current / totalVal : 1 / coins.length;
        return s + share * (COIN_RISK[c] || 65);
      }, 0);
      const riskScore = Math.round(weightedRisk);
      setRiskData({
        score: riskScore,
        level: riskScore < 35 ? 'low' : riskScore < 60 ? 'medium' : 'high',
        breakdown: coins.map(c => ({
          coin: c,
          risk: COIN_RISK[c] || 65,
          share: totalVal > 0 ? ((cs[c].current / totalVal) * 100).toFixed(1) : '0.0',
        })).sort((a, b) => b.risk - a.risk),
      });
      setPortfolioSummary(summaryLines.join('\n'));

      // ── Кореляція з BTC ──────────────────────────────────────────
      const corr = coins.map(c => {
        const val = BTC_CORRELATION[c] ?? 0.55;
        return { coin: c, value: val, level: val > 0.75 ? 'high' : val > 0.45 ? 'medium' : 'low' };
      }).sort((a, b) => b.value - a.value);
      setCorrelation(corr);

      setLoading(false);
    };

    build();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portfolio, t]);

  const chartBase  = { responsive: true, maintainAspectRatio: false };
  const gridColor  = isDark ? '#1e293b' : '#f1f5f9';
  const tickColor  = isDark ? '#94a3b8' : '#64748b';
  const axisOpts   = {
    x: { ticks: { color: tickColor }, grid: { color: gridColor } },
    y: { ticks: { color: tickColor }, grid: { color: gridColor } },
  };
  const roundOpts  = { ...chartBase, plugins: makePlugins(isDark) };
  const barOpts    = { ...chartBase, plugins: makePlugins(isDark), scales: axisOpts };
  const lineOpts   = {
    ...chartBase,
    plugins: { ...makePlugins(isDark), legend: { display: false } },
    scales: axisOpts,
  };

  if (!portfolio || portfolio.length === 0) {
    return <CenteredMsg icon="📊" title={t('analytics.emptyTitle')} sub={t('analytics.emptySub')} />;
  }

  const isPnlPositive = stats && parseFloat(stats.totalPnl) >= 0;
  const coinList  = Object.entries(coinStats);
  const bestCoin  = coinList.length > 0 ? coinList.reduce((a, b) => b[1].pnlPct > a[1].pnlPct ? b : a) : null;
  const worstCoin = coinList.length > 0 ? coinList.reduce((a, b) => b[1].pnlPct < a[1].pnlPct ? b : a) : null;



  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('analytics.title')}</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{t('analytics.subtitle')}</p>
      </div>

      {/* ── ALL-TIME STATS (з усієї історії транзакцій) ── */}
      {allTimeStats && (
        <div className="bg-gradient-to-r from-indigo-50 to-cyan-50 dark:from-indigo-900/20 dark:to-cyan-900/20 border border-indigo-200 dark:border-indigo-500/30 rounded-xl p-5">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">
            📊 {t('analytics.allTimeTitle')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('analytics.allTimeInvested')}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                ${allTimeStats.totalInvested.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('analytics.allTimeRealized')}</p>
              <p className={`text-xl font-bold mt-0.5 ${
                allTimeStats.realizedPnl >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
              }`}>
                {allTimeStats.realizedPnl >= 0 ? '+' : ''}${allTimeStats.realizedPnl.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('analytics.allTimeUnrealized')}</p>
              <p className={`text-xl font-bold mt-0.5 ${
                stats && parseFloat(stats.totalPnl) >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
              }`}>
                {stats ? `${parseFloat(stats.totalPnl) >= 0 ? '+' : ''}$${stats.totalPnl}` : '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-stretch">
          <StatCard label={t('analytics.invested')}     value={`$${stats.totalInvested}`} />
          <StatCard label={t('analytics.currentValue')} value={`$${stats.totalCurrent}`} />
          <StatCard
            label={t('analytics.pnl')}
            value={`${isPnlPositive ? '+' : ''}$${stats.totalPnl}`}
            sub={`${isPnlPositive ? '+' : ''}${stats.pnlPercent}%`}
            positive={isPnlPositive}
          />
          <StatCard
            label={t('analytics.avgChange')}
            value={`${parseFloat(stats.avgChange) >= 0 ? '+' : ''}${stats.avgChange}%`}
            positive={parseFloat(stats.avgChange) >= 0}
          />
        </div>
      )}


      {/* ── Єдина уніфікована сітка: ВСІ блоки однакової висоти h-72 ── */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* 1. Динаміка інвестицій — 2 колонки */}
          {lineData && (
            <div className="md:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col h-72">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 shrink-0">
                {t('analytics.lineTitle')}
              </h2>
              <div className="flex-1 min-h-0">
                <Line data={lineData} options={lineOpts} />
              </div>
            </div>
          )}

          {/* 2. Розподіл за поточною вартістю */}
          {pieData && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col h-72">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 shrink-0">
                {t('analytics.pieTitle')}
              </h2>
              <div className="flex-1 min-h-0">
                <Pie data={pieData} options={roundOpts} />
              </div>
            </div>
          )}

          {/* 3. Розподіл за сумою інвестицій */}
          {doughnutData && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col h-72">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 shrink-0">
                {t('analytics.doughnutTitle')}
              </h2>
              <div className="flex-1 min-h-0">
                <Doughnut data={doughnutData} options={roundOpts} />
              </div>
            </div>
          )}

          {/* 4. Порівняння: інвестовано vs поточна вартість — 2 колонки */}
          {barData && (
            <div className="md:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col h-72">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 shrink-0">
                {t('analytics.barTitle')}
              </h2>
              <div className="flex-1 min-h-0">
                <Bar data={barData} options={barOpts} />
              </div>
            </div>
          )}

          {/* 5. Загальний ROI */}
          {extraStats && (() => {
            const roiPos = parseFloat(extraStats.totalRoi) >= 0;
            return (
              <div className={`rounded-xl p-5 border flex flex-col justify-between h-72 ${
                roiPos
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                  : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
              }`}>
                <p className={`text-xs font-semibold uppercase tracking-wider ${
                  roiPos ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                }`}>
                  {t('analytics.totalRoi')}
                </p>
                <div>
                  <p className={`font-bold text-5xl mb-2 ${
                    roiPos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'
                  }`}>
                    {roiPos ? '+' : ''}{extraStats.totalRoi}%
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">{t('analytics.roiDesc')}</p>
                </div>
                <p className="text-slate-400 dark:text-slate-500 text-xs">
                  {t('analytics.invested')}: ${stats?.totalInvested} → ${stats?.totalCurrent}
                </p>
              </div>
            );
          })()}

          {/* 6. Домінування у портфелі */}
          {extraStats?.dominanceCoin && (
            <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 rounded-xl p-5 flex flex-col justify-between h-72">
              <p className="text-indigo-700 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
                {t('analytics.dominance')}
              </p>
              <div>
                <p className="text-slate-900 dark:text-white font-bold text-2xl mb-1">
                  {extraStats.dominanceCoin}
                </p>
                <p className="text-indigo-600 dark:text-indigo-400 font-bold text-5xl">
                  {extraStats.dominancePct}%
                </p>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-sm">{t('analytics.dominanceDesc')}</p>
            </div>
          )}

          {/* 7. Найприбутковіша монета */}
          {bestCoin && (
            <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-5 flex flex-col justify-between h-72">
              <p className="text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                {t('analytics.bestCoin')}
              </p>
              <div>
                <p className="text-slate-900 dark:text-white font-bold text-2xl mb-2">{bestCoin[0]}</p>
                <p className="text-emerald-600 dark:text-emerald-400 font-bold text-4xl">
                  +{bestCoin[1].pnlPct.toFixed(2)}%
                </p>
              </div>
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-lg">
                +${bestCoin[1].pnl.toFixed(2)}
              </p>
            </div>
          )}

          {/* 8. Найзбитковіша монета */}
          {worstCoin && worstCoin[0] !== bestCoin?.[0] && (
            <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl p-5 flex flex-col justify-between h-72">
              <p className="text-rose-700 dark:text-rose-400 text-xs font-semibold uppercase tracking-wider">
                {t('analytics.worstCoin')}
              </p>
              <div>
                <p className="text-slate-900 dark:text-white font-bold text-2xl mb-2">{worstCoin[0]}</p>
                <p className={`font-bold text-4xl ${worstCoin[1].pnl < 0 ? 'text-rose-600 dark:text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {worstCoin[1].pnlPct >= 0 ? '+' : ''}{worstCoin[1].pnlPct.toFixed(2)}%
                </p>
              </div>
              <p className={`font-semibold text-lg ${worstCoin[1].pnl < 0 ? 'text-rose-600 dark:text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {worstCoin[1].pnl >= 0 ? '+' : ''}${worstCoin[1].pnl.toFixed(2)}
              </p>
            </div>
          )}

        </div>
      )}

      {/* ═══ ДВОКОЛОНКОВИЙ LAYOUT: ГРАФІКИ | AI ЧАТ ═══ */}
      {!loading && (
        <div className="flex flex-col xl:flex-row gap-6 items-stretch">

          {/* ── ЛІВА КОЛОНКА: всі графіки та аналітика ── */}
          <div className="flex-1 min-w-0 space-y-4 xl:max-w-[65%]">

          {riskData && (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">{t('analytics.riskTitle')}</h2>
            <div className="flex items-center gap-6 mb-5">
              {/* Індикатор */}
              <div className="relative w-28 h-28 shrink-0">
                <svg className="w-28 h-28" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="10" className="dark:stroke-slate-700" />
                  <circle cx="50" cy="50" r="40" fill="none"
                    stroke={riskData.level === 'low' ? '#4ade80' : riskData.level === 'medium' ? '#fb923c' : '#f43f5e'}
                    strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${(riskData.score / 100) * 251.2} 251.2`}
                    transform="rotate(-90 50 50)" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">{riskData.score}</span>
                  <span className="text-xs text-slate-500">/100</span>
                </div>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('analytics.riskScore')}</p>
                <p className={`text-xl font-bold ${
                  riskData.level === 'low' ? 'text-emerald-500' : riskData.level === 'medium' ? 'text-amber-500' : 'text-rose-500'
                }`}>
                  {riskData.level === 'low' ? t('analytics.riskLow') : riskData.level === 'medium' ? t('analytics.riskMedium') : t('analytics.riskHigh')}
                </p>
                <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">{t('analytics.riskDesc')}</p>
              </div>
            </div>
            {/* Таблиця ризиків */}
            <div className="space-y-2">
              {riskData.breakdown.map(({ coin, risk, share }) => (
                <div key={coin} className="flex items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300 text-xs w-24 truncate font-medium">{coin}</span>
                  <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ width: `${risk}%`,
                      background: risk < 35 ? '#4ade80' : risk < 60 ? '#fb923c' : '#f43f5e' }} />
                  </div>
                  <span className="text-xs text-slate-400 w-8 text-right">{risk}</span>
                  <span className="text-xs text-slate-400 w-10 text-right">{share}%</span>
                </div>
              ))}
            </div>
          </div>
          )}

          {/* 2. Диверсифікація за категоріями */}
          {categoryData && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">{t('analytics.categoryTitle')}</h2>
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <div className="w-36 h-36 shrink-0">
                  <Doughnut data={categoryData.chartData} options={{ ...roundOpts, plugins: { ...makePlugins(isDark), legend: { display: false } } }} />
                </div>
                <div className="flex-1 space-y-2">
                  {categoryData.breakdown.map(({ cat, pct, color }) => (
                    <div key={cat} className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
                      <span className="text-slate-600 dark:text-slate-300 text-xs flex-1">{cat}</span>
                      <span className="text-slate-900 dark:text-white text-xs font-bold">{pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

            {/* 4. Кореляція з BTC */}
            {correlationData.length > 0 && (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('analytics.correlationTitle')}</h2>
                <p className="text-slate-400 dark:text-slate-500 text-xs mb-4">{t('analytics.correlationNote')}</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[t('analytics.correlationAsset'), t('analytics.correlationTitle'), t('analytics.correlationDesc'), ''].map(h => (
                          <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                      {correlationData.map(({ coin, value, level }) => (
                        <tr key={coin} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">{coin}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-24 bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                                <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(value * 100).toFixed(0)}%` }} />
                              </div>
                              <span className="text-slate-600 dark:text-slate-300 text-xs">{(value * 100).toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
                              level === 'high' ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400'
                              : level === 'medium' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                              : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                            }`}>
                              {level === 'high' ? t('analytics.correlationHigh') : level === 'medium' ? t('analytics.correlationMedium') : t('analytics.correlationLow')}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-400 text-xs">
                            {level === 'high' ? `🔥 ${t('analytics.corrHigh')}` : level === 'medium' ? `⚖️ ${t('analytics.corrMedium')}` : `✅ ${t('analytics.corrLow')}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div> {/* /ліва колонка */}

          {/* ── ПРАВА КОЛОНКА: AI ЧАТ ── */}
          {portfolioSummary && (
            <div className="w-full xl:w-[35%] shrink-0">
              <AiAdvisor portfolioSummary={portfolioSummary} />
            </div>
          )}

        </div>
      )}
    </div>
  );
}

// StatCard with h-full for equal-height grid alignment
function StatCard({ label, value, sub, positive }) {
  const color = positive === undefined ? 'text-slate-900 dark:text-white'
    : positive ? 'text-emerald-500 dark:text-emerald-400'
    : 'text-rose-600 dark:text-rose-500';
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 h-full flex flex-col justify-between">
      <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      {sub && <p className={`text-xs mt-0.5 font-medium ${color}`}>{sub}</p>}
    </div>
  );
}

function CenteredMsg({ icon, title, sub }) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <p className="text-4xl mb-3">{icon}</p>
        <p className="text-slate-700 dark:text-slate-300 text-lg font-medium mb-1">{title}</p>
        <p className="text-slate-500 text-sm">{sub}</p>
      </div>
    </div>
  );
}

export default Analytics;

