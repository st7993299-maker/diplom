import React from 'react';

// Settings — сторінка налаштувань (заглушка для майбутнього розширення)
function Settings() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-white">Налаштування</h1>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
        <p className="text-4xl mb-4">⚙️</p>
        <p className="text-slate-300 font-medium mb-2">Розділ у розробці</p>
        <p className="text-slate-500 text-sm">Тут будуть налаштування профілю та додаткові опції.</p>
      </div>
    </div>
  );
}

export default Settings;
