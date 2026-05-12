import React, { useState, useEffect } from 'react';
import { POPULAR_CRYPTOS } from '../constants/cryptocurrencies';
import { useTranslation } from 'react-i18next';

// CryptoSearchInput — спільний компонент пошуку криптовалюти.
function CryptoSearchInput({ onSelect, selectedCrypto, onClear }) {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm]         = useState('');
  const [filteredCrypto, setFilteredCrypto] = useState([]);

  useEffect(() => {
    if (!searchTerm.trim()) { setFilteredCrypto([]); return; }
    const lower   = searchTerm.toLowerCase();
    const results = POPULAR_CRYPTOS.filter(
      c => c.name.toLowerCase().includes(lower) || c.symbol.toLowerCase().includes(lower)
    );
    setFilteredCrypto(results.slice(0, 8));
  }, [searchTerm]);

  if (selectedCrypto) {
    return (
      <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg">
        {selectedCrypto.image && (
          <img src={selectedCrypto.image} alt={selectedCrypto.name} className="w-6 h-6 rounded-full"
            onError={e => { e.target.style.display = 'none'; }} />
        )}
        <span className="text-slate-900 dark:text-white font-medium">{selectedCrypto.name}</span>
        <span className="text-slate-500 dark:text-slate-400 text-sm">({selectedCrypto.symbol.toUpperCase()})</span>
        <button type="button" onClick={onClear}
          className="ml-auto text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors">✕</button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        placeholder={t('search.placeholder')}
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        autoComplete="off"
        className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
      />

      {searchTerm.trim() !== '' && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
          {filteredCrypto.length > 0 ? (
            filteredCrypto.map(crypto => (
              <button key={crypto.id} type="button"
                onClick={() => { onSelect(crypto); setSearchTerm(''); setFilteredCrypto([]); }}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                <div className="flex items-center gap-3">
                  {crypto.image && (
                    <img src={crypto.image} alt="" className="w-6 h-6 rounded-full"
                      onError={e => { e.target.style.display = 'none'; }} />
                  )}
                  <span className="text-slate-900 dark:text-white text-sm font-medium">{crypto.name}</span>
                </div>
                <span className="text-slate-500 dark:text-slate-400 text-xs">{crypto.symbol.toUpperCase()}</span>
              </button>
            ))
          ) : (
            <p className="px-4 py-3 text-slate-500 dark:text-slate-400 text-sm text-center">
              {t('search.noResults', { term: searchTerm })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default CryptoSearchInput;
