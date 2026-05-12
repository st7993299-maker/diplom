import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

// Акордеон-компонент для FAQ
function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(prev => !prev)}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
      >
        <span className="text-slate-900 dark:text-white font-medium text-sm pr-4">{q}</span>
        <span className={`text-indigo-400 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`}>▼</span>
      </button>
      {open && (
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

// Help — сторінка довідки з FAQ, інструкцією, формулами та контактами.
function Help() {
  const { t } = useTranslation();

  // Кроки інструкції — з i18n
  const HOW_TO_STEPS = [
    { num: '01', icon: '📝', title: t('help.step1Title'), desc: t('help.step1Desc') },
    { num: '02', icon: '➕', title: t('help.step2Title'), desc: t('help.step2Desc') },
    { num: '03', icon: '💰', title: t('help.step3Title'), desc: t('help.step3Desc') },
    { num: '04', icon: '📊', title: t('help.step4Title'), desc: t('help.step4Desc') },
    { num: '05', icon: '🌍', title: t('help.step5Title'), desc: t('help.step5Desc') },
    { num: '06', icon: '🤖', title: t('help.step6Title'), desc: t('help.step6Desc') },
  ];

  // FAQ — з i18n (9 запитань)
  const FAQ_ITEMS = [
    { q: t('help.faq1Q'), a: t('help.faq1A') },
    { q: t('help.faq2Q'), a: t('help.faq2A') },
    { q: t('help.faq3Q'), a: t('help.faq3A') },
    { q: t('help.faq4Q'), a: t('help.faq4A') },
    { q: t('help.faq5Q'), a: t('help.faq5A') },
    { q: t('help.faq6Q'), a: t('help.faq6A') },
    { q: t('help.faq7Q'), a: t('help.faq7A') },
    { q: t('help.faq8Q'), a: t('help.faq8A') },
    { q: t('help.faq9Q'), a: t('help.faq9A') },
  ];

  return (
    <div className="space-y-10 w-full">

      {/* ── ЗАГОЛОВОК ── */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('help.title')}</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{t('help.subtitle')}</p>
      </div>

      {/* ── ІНСТРУКЦІЯ КОРИСТУВАЧА ── */}
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t('help.howToStart')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {HOW_TO_STEPS.map(({ num, icon, title, desc }) => (
            <div key={num} className="flex gap-4 p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-500/40 transition-colors">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <span className="text-2xl">{icon}</span>
                <span className="text-indigo-500 dark:text-indigo-400 font-bold text-xs">{num}</span>
              </div>
              <div>
                <h3 className="text-slate-900 dark:text-white font-semibold text-sm mb-1">{title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── ФОРМУЛИ РОЗРАХУНКІВ ── */}
      <section className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-indigo-800 dark:text-indigo-300 mb-4">{t('help.pnlFormulaTitle')}</h2>
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-3 font-mono text-slate-800 dark:text-slate-200 border border-indigo-200 dark:border-slate-600 text-sm">
            {t('help.pnlFormula1')}
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-3 font-mono text-slate-800 dark:text-slate-200 border border-indigo-200 dark:border-slate-600 text-sm">
            {t('help.pnlFormula2')}
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-3 font-mono text-slate-800 dark:text-slate-200 border border-indigo-200 dark:border-slate-600 text-sm">
            {t('help.riskFormula')}
          </div>
          <p className="text-indigo-700 dark:text-indigo-400 text-xs mt-2">{t('help.pnlFormulaNote')}</p>
        </div>
      </section>

      {/* ── AI ADVISOR СЕКЦІЯ ── */}
      <section className="bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl p-6 text-white">
        <div className="flex items-start gap-4">
          <span className="text-4xl shrink-0">🤖</span>
          <div>
            <h2 className="text-lg font-bold mb-1">{t('help.aiTitle')}</h2>
            <p className="text-indigo-100 text-sm leading-relaxed">{t('help.aiDesc')}</p>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t('help.faqTitle')}</h2>
        <div className="space-y-2">
          {FAQ_ITEMS.map((item, i) => (
            <FaqItem key={i} q={item.q} a={item.a} />
          ))}
        </div>
      </section>

      {/* ── КОНТАКТИ ── */}
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t('help.contacts')}</h2>
        <a
          href="mailto:sashaprokhorov758@gmail.com"
          className="inline-flex items-center gap-3 p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-colors group"
        >
          <span className="text-2xl">✉️</span>
          <div>
            <p className="text-slate-900 dark:text-white font-medium text-sm group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors">Email</p>
            <p className="text-slate-500 text-xs mt-0.5">sashaprokhorov758@gmail.com</p>
          </div>
        </a>
      </section>

    </div>
  );
}

export default Help;
