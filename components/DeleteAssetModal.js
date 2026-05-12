import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, deleteDoc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { ModalOverlay } from './AddAssetModal';

function DeleteAssetModal({ item, assetGroup, currentUser, onClose }) {
  const { t } = useTranslation();
  const [reason, setReason]             = useState('');
  const [salePrice, setSalePrice]       = useState('');
  const [quantitySold, setQuantitySold] = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

  const availableQty = item?.quantity || 0;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!reason || !salePrice || !quantitySold) {
      setError(t('modal.fillAll'));
      return;
    }
    const qty = parseFloat(quantitySold);
    if (qty <= 0 || qty > availableQty) {
      setError(`${t('modal.qtyError')} ${availableQty}`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const remaining = availableQty - qty;
      if (remaining === 0) {
        await deleteDoc(doc(db, 'portfolio', item.id));
      } else {
        await updateDoc(doc(db, 'portfolio', item.id), { quantity: remaining });
      }
      await addDoc(collection(db, 'transactions'), {
        userId: currentUser.uid, userEmail: currentUser.email,
        coin: item.coin, type: 'sell', quantity: qty,
        salePrice: parseFloat(salePrice), reason, timestamp: new Date(),
      });
      onClose();
    } catch (err) {
      setError(t('modal.deleteError') + err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5 ' +
    'text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 ' +
    'focus:outline-none focus:border-indigo-500 transition-colors text-sm';

  return (
    <ModalOverlay onClose={onClose}>
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('modal.sellTitle')} {item?.coin}
        </h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors text-xl leading-none">✕</button>
      </div>

      {/* Попередження */}
      <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl mb-5">
        <span className="text-amber-500 dark:text-amber-400">⚠️</span>
        <p className="text-amber-700 dark:text-amber-300 text-xs">
          {t('modal.available')} <strong>{availableQty}</strong> {item?.coin}
        </p>
      </div>

      <form onSubmit={handleConfirm} className="space-y-4">
        {/* Причина */}
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">{t('modal.reason')}</label>
          <select value={reason} onChange={e => setReason(e.target.value)} required
            className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm">
            <option value="">{t('modal.selectReason')}</option>
            <option value="sell">{t('modal.reasonSell')}</option>
            <option value="transfer">{t('modal.reasonTransfer')}</option>
            <option value="lost">{t('modal.reasonLost')}</option>
            <option value="other">{t('modal.reasonOther')}</option>
          </select>
        </div>

        {/* Ціна та кількість */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">{t('modal.salePrice')}</label>
            <input type="number" step="0.01" min="0"
              value={salePrice} onChange={e => setSalePrice(e.target.value)}
              placeholder="0.00" required className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              {t('modal.quantitySold')} <span className="text-slate-600">{t('modal.maxQty')} {availableQty}</span>
            </label>
            <input type="number" step="0.00000001" min="0" max={availableQty}
              value={quantitySold} onChange={e => setQuantitySold(e.target.value)}
              placeholder="0.00" required className={inputClass} />
          </div>
        </div>

        {error && (
          <p className="text-rose-600 dark:text-rose-400 text-sm py-2 px-3 bg-rose-50 dark:bg-rose-500/10 rounded-lg border border-rose-200 dark:border-rose-500/20">
            ❌ {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading}
            className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-medium py-2.5 rounded-lg transition-colors text-sm">
            {loading ? t('modal.processing') : t('modal.confirmSell')}
          </button>
          <button type="button" onClick={onClose}
            className="flex-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium py-2.5 rounded-lg transition-colors text-sm">
            {t('modal.cancel')}
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}

export default DeleteAssetModal;
