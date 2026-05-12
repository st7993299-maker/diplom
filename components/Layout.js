import React from 'react';
import Header from './Header';
import Sidebar from './Sidebar';

// Layout — головна обгортка для всіх сторінок.
// Підтримує light/dark mode через класи Tailwind.
function Layout({ children, currentUser, onLogout, isDarkMode, onToggleTheme }) {
  return (
    // Светла тема: bg-gray-100 (м'який сірий, не дратує очі) / Темна: bg-slate-900
    <div className="min-h-screen bg-gray-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
      <Header
        currentUser={currentUser}
        onLogout={onLogout}
        isDarkMode={isDarkMode}
        onToggleTheme={onToggleTheme}
      />
      <div className="flex pt-16">
        <Sidebar currentUser={currentUser} />
        {/* md:ml-64 — відступ зліва рівний ширині сайдбару */}
        <main className="flex-1 min-w-0 p-4 md:p-6 md:ml-64">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;
