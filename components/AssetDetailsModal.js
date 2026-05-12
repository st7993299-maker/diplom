import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, deleteDoc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { ModalOverlay } from './AddAssetModal';

// AssetDetailsModal — consolidated view for a coin group.
// Fixes the $NaN bug by computing everything from items[] with Number() casts.
// Sell button uses FIFO to deduct from multiple Firestore records.
function AssetDetailsModal({ assetGroup, currentUser, currentPrice = 0, onClose }) {
  const { t } = useTranslation();
  const [showSell, setShowSell] = useState(false);
  const [salePrice, setSalePrice]       = useState('');
  const [quantitySold, setQuantitySold] = useState('');
  const [reason, setReason]             = useState('');
  const [selling, setSelling]           = useState(false);
  const [error, setError]               = useState('');

  // ── Compute aggregates directly from items (Number() casts prevent NaN) ──
  const totalQuantity = assetGroup.items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0), 0
  );
  const totalInvested = assetGroup.items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0), 0
  );
  const currentValue = totalQuantity * (Number(currentPrice) || 0);
  // Guard against division-by-zero → avgBuyPrice stays 0 if no coins held
  const avgBuyPrice  = totalQuantity > 0 ? totalInvested / totalQuantity : 0;
  const pnl          = currentValue - totalInvested;
  const pnlPercent   = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;
  const isPnlPos     = pnl >= 0;

  // ── FIFO sell handler ──
  const handleSell = async (e) => {
    e.preventDefault();
    if (!reason || !salePrice || !quantitySold) {
      setError(t('modal.fillAll'));
      return;
    }
    const qty = parseFloat(quantitySold);
    if (isNaN(qty) || qty <= 0 || qty > totalQuantity) {
      setError(`${t('modal.qtyError')} ${totalQuantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}`);
      return;
    }

    setSelling(true);
    setError('');
    try {
      // Sort oldest first (FIFO)
      const sorted = [...assetGroup.items].sort((a, b) => {
        const da = a.savedAt?.toDate ? a.savedAt.toDate() : new Date(a.savedAt || 0);
        const db_ = b.savedAt?.toDate ? b.savedAt.toDate() : new Date(b.savedAt || 0);
        return da - db_;
      });

      let remaining = qty;
      for (const item of sorted) {
        if (remaining <= 0) break;
        const itemQty = Number(item.quantity) || 0;
        if (itemQty <= remaining) {
          await deleteDoc(doc(db, 'portfolio', item.id));
          remaining -= itemQty;
        } else {
          await updateDoc(doc(db, 'portfolio', item.id), {
            quantity: parseFloat((itemQty - remaining).toFixed(8)),
          });
          remaining = 0;
        }
      }

      // Record the sell transaction
      await addDoc(collection(db, 'transactions'), {
        userId:    currentUser.uid,
        userEmail: currentUser.email,
        coin:      assetGroup.coin,
        type:      'sell',
        quantity:  qty,
        salePrice: parseFloat(salePrice),
        reason,
        timestamp: new Date(),
      });

      onClose();
    } catch (err) {
      setError(t('modal.deleteError') + err.message);
    } finally {
      setSelling(false);
    }
  };

  const inputClass =
    'w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5 ' +
    'text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 ' +
    'focus:outline-none focus:border-indigo-500 transition-colors text-sm';

  const statRows = [
    {
      label: t('modal.totalInvested'),
      value: `$${totalInvested.toFixed(2)}`,
    },
    {
      label: t('modal.currentTotalValue'),
      value: Number(currentPrice) > 0 ? `$${currentValue.toFixed(2)}` : '—',
    },
    {
      label: t('modal.avgPrice'),
      value: `$${avgBuyPrice.toFixed(2)}`,
    },
    {
      label: t('modal.totalQuantity'),
      value: totalQuantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 }),
    },
  ];

  return (
    <ModalOverlay onClose={onClose}>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{assetGroup.coin}</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
            {assetGroup.items.length}{' '}
            {assetGroup.items.length === 1 ? t('portfolio.record') : t('portfolio.records')}
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors text-xl leading-none"
        >
          ✕
        </button>
      </div>

      {/* ── Stat cards (2×2 grid, equal height) ── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {statRows.map(({ label, value }) => (
          <div
            key={label}
            className="bg-slate-100 dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-700"
          >
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-0.5">{label}</p>
            <p className="text-slate-900 dark:text-white font-semibold text-sm">{value}</p>
          </div>
        ))}
      </div>

      {/* ── PNL block ── */}
      <div
        className={`rounded-xl p-4 mb-5 border ${
          isPnlPos
            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
            : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
        }`}
      >
        <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{t('modal.pnlLabel')}</p>
        <p
          className={`text-xl font-bold ${
            isPnlPos ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'
          }`}
        >
          {isPnlPos ? '+' : ''}${pnl.toFixed(2)}
          <span className="text-sm font-medium ml-2">
            ({isPnlPos ? '+' : ''}{pnlPercent.toFixed(2)}%)
          </span>
        </p>
      </div>

      {/* ── Sell / Close section ── */}
      {!showSell ? (
        <div className="flex gap-3">
          <button
            onClick={() => setShowSell(true)}
            className="flex-1 py-2.5 bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 text-sm font-medium rounded-lg transition-colors"
          >
            {t('modal.sellBtn')}
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors"
          >
            {t('modal.closeBtn')}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSell} className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {t('modal.sellTitle')} {assetGroup.coin}
          </h3>

          {/* Available qty warning */}
          <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl">
            <span className="text-amber-500 dark:text-amber-400">⚠️</span>
            <p className="text-amber-700 dark:text-amber-300 text-xs">
              {t('modal.available')}{' '}
              <strong>
                {totalQuantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}
              </strong>{' '}
              {assetGroup.coin}
            </p>
          </div>

          {/* Reason */}
          <select
            value={reason}
            onChange={e => setReason(e.target.value)}
            required
            className={inputClass}
          >
            <option value="">{t('modal.selectReason')}</option>
            <option value="sell">{t('modal.reasonSell')}</option>
            <option value="transfer">{t('modal.reasonTransfer')}</option>
            <option value="lost">{t('modal.reasonLost')}</option>
            <option value="other">{t('modal.reasonOther')}</option>
          </select>

          {/* Price + Quantity */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t('modal.salePrice')}
              </label>
              <input
                type="number" step="0.01" min="0"
                value={salePrice}
                onChange={e => setSalePrice(e.target.value)}
                placeholder="0.00"
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t('modal.quantitySold')}{' '}
                <span className="text-slate-600 dark:text-slate-500">
                  {t('modal.maxQty')} {totalQuantity.toLocaleString('uk-UA', { maximumFractionDigits: 8 })}
                </span>
              </label>
              <input
                type="number" step="0.00000001" min="0" max={totalQuantity}
                value={quantitySold}
                onChange={e => setQuantitySold(e.target.value)}
                placeholder="0.00"
                required
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p className="text-rose-600 dark:text-rose-400 text-sm py-2 px-3 bg-rose-50 dark:bg-rose-500/10 rounded-lg border border-rose-200 dark:border-rose-500/20">
              ❌ {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={selling}
              className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
            >
              {selling ? t('modal.processing') : t('modal.confirmSell')}
            </button>
            <button
              type="button"
              onClick={() => { setShowSell(false); setError(''); setSalePrice(''); setQuantitySold(''); setReason(''); }}
              className="flex-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium py-2.5 rounded-lg transition-colors text-sm"
            >
              {t('modal.cancel')}
            </button>
          </div>
        </form>
      )}
    </ModalOverlay>
  );
}

export default AssetDetailsModal;
