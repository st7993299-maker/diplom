import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import CryptoSearchInput from './CryptoSearchInput';

function AddAssetModal({ currentUser, onClose }) {
  const { t } = useTranslation();
  const [selectedCrypto, setSelectedCrypto] = useState(null);
  const [quantity, setQuantity]             = useState('');
  const [purchasePrice, setPurchasePrice]   = useState('');
  const [notes, setNotes]                   = useState('');
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCrypto || !quantity || !purchasePrice) {
      setError(t('modal.fillRequired'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const now = new Date();
      await addDoc(collection(db, 'portfolio'), {
        userId: currentUser.uid, userEmail: currentUser.email,
        coin: selectedCrypto.name, quantity: parseFloat(quantity),
        purchasePrice: parseFloat(purchasePrice), notes: notes.trim(), savedAt: now,
      });
      await addDoc(collection(db, 'transactions'), {
        userId: currentUser.uid, userEmail: currentUser.email,
        coin: selectedCrypto.name, type: 'buy',
        quantity: parseFloat(quantity), price: parseFloat(purchasePrice), timestamp: now,
      });
      onClose();
    } catch (err) {
      setError(t('modal.saveError') + err.message);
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
      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">{t('modal.addAsset')}</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Пошук криптовалюти */}
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            {t('modal.crypto')}
          </label>
          <CryptoSearchInput
            selectedCrypto={selectedCrypto}
            onSelect={setSelectedCrypto}
            onClear={() => setSelectedCrypto(null)}
          />
        </div>

        {/* Кількість та ціна */}
        {selectedCrypto && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('modal.quantity')}
                </label>
                <input type="number" step="0.00000001" min="0"
                  value={quantity} onChange={e => setQuantity(e.target.value)}
                  placeholder="0.5" required className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('modal.buyPrice')}
                </label>
                <input type="number" step="0.01" min="0"
                  value={purchasePrice} onChange={e => setPurchasePrice(e.target.value)}
                  placeholder="50000" required className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t('modal.notes')} <span className="text-slate-400">{t('modal.notesOptional')}</span>
              </label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)}
                placeholder={t('modal.notesPh')} rows={2}
                className={inputClass + ' resize-none'} />
            </div>
          </>
        )}

        {error && (
          <p className="text-rose-600 dark:text-rose-400 text-sm py-2 px-3 bg-rose-50 dark:bg-rose-500/10 rounded-lg border border-rose-200 dark:border-rose-500/20">
            ❌ {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading || !selectedCrypto}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-medium py-2.5 rounded-lg transition-colors text-sm">
            {loading ? t('common.saving') : t('modal.addBtn')}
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

export function ModalOverlay({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export default AddAssetModal;
