import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// About — сторінка «Про платформу». Повна ширина, адаптивна, i18n.
function About({ currentUser }) {
  const { t } = useTranslation();

  // Технологічний стек
  const TECH = [
    { icon: '⚛️', name: 'React 19',   desc: t('about.tech1Desc') },
    { icon: '🔥', name: 'Firebase',   desc: t('about.tech2Desc') },
    { icon: '🦎', name: 'CoinGecko',  desc: t('about.tech3Desc') },
    { icon: '📊', name: 'Chart.js',   desc: t('about.tech4Desc') },
    { icon: '🤖', name: 'Groq AI',    desc: t('about.tech5Desc') },
    { icon: '🌐', name: 'i18next',    desc: t('about.tech6Desc') },
  ];

  // Основні можливості платформи
  const FEATURES = [
    { num: '01', title: t('about.feat1Title'), desc: t('about.feat1Desc'), icon: '💼' },
    { num: '02', title: t('about.feat2Title'), desc: t('about.feat2Desc'), icon: '📊' },
    { num: '03', title: t('about.feat3Title'), desc: t('about.feat3Desc'), icon: '📈' },
    { num: '04', title: t('about.feat4Title'), desc: t('about.feat4Desc'), icon: '🌍' },
    { num: '05', title: t('about.feat5Title'), desc: t('about.feat5Desc'), icon: '🔒' },
    { num: '06', title: t('about.feat6Title'), desc: t('about.feat6Desc'), icon: '📋' },
    { num: '07', title: t('about.feat7Title'), desc: t('about.feat7Desc'), icon: '🤖' },
    { num: '08', title: t('about.feat8Title'), desc: t('about.feat8Desc'), icon: '⚡' },
  ];

  // Переваги платформи
  const WHY = [
    { icon: '⚡', title: t('about.why1Title'), desc: t('about.why1Desc') },
    { icon: '🔒', title: t('about.why2Title'), desc: t('about.why2Desc') },
    { icon: '📱', title: t('about.why3Title'), desc: t('about.why3Desc') },
    { icon: '🆓', title: t('about.why4Title'), desc: t('about.why4Desc') },
    { icon: '🤖', title: t('about.why5Title'), desc: t('about.why5Desc') },
    { icon: '🌐', title: t('about.why6Title'), desc: t('about.why6Desc') },
  ];

  return (
    <div className="space-y-10 w-full">

      {/* ── ГЕРОЙ ── */}
      <section className="bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-cyan-950/30 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-8 md:p-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-xl">₿</div>
          <div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">CryptoMetrics</span>
            <span className="ml-2 text-xs bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full font-semibold">v1.9.1</span>
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4 leading-snug max-w-2xl">
          {t('about.heroTitle1')}<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-cyan-500">
            {t('about.heroTitle2')}
          </span>
        </h1>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mb-6 text-base">
          {t('about.heroDesc')}
        </p>
        {/* Значки ключових метрик */}
        <div className="flex flex-wrap gap-4 mb-8">
          {[
            { label: t('about.metricAssets'), value: '30+' },
            { label: t('about.metricCharts'), value: '8' },
            { label: t('about.metricAi'), value: 'LLaMA 3' },
            { label: t('about.metricLang'), value: 'UA / EN' },
          ].map(m => (
            <div key={m.label} className="bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-center">
              <p className="text-indigo-600 dark:text-indigo-400 font-bold text-xl">{m.value}</p>
              <p className="text-slate-500 text-xs mt-0.5">{m.label}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {!currentUser && (
            <Link to="/signup"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-colors text-sm">
              {t('about.startFree')}
            </Link>
          )}
          <Link to="/market-overview"
            className="px-6 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 font-semibold rounded-xl transition-colors text-sm">
            {t('about.marketAnalytics')}
          </Link>
        </div>
      </section>

      {/* ── ТЕХНОЛОГІЧНИЙ СТЕК ── */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-5">{t('about.techStack')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {TECH.map(({ icon, name, desc }) => (
            <div key={name} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-colors">
              <p className="text-3xl mb-2">{icon}</p>
              <p className="text-slate-900 dark:text-white font-semibold text-sm">{name}</p>
              <p className="text-slate-500 text-xs mt-0.5">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ОСНОВНІ МОЖЛИВОСТІ ── */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-5">{t('about.features')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FEATURES.map(({ num, icon, title, desc }) => (
            <div key={num}
              className="flex gap-4 p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-500/40 transition-colors">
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

      {/* ── AI ADVISOR HIGHLIGHT ── */}
      <section className="bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-2xl p-8 text-white">
        <div className="flex items-start gap-5">
          <div className="text-5xl shrink-0">🤖</div>
          <div>
            <h2 className="text-2xl font-bold mb-2">{t('about.aiTitle')}</h2>
            <p className="text-indigo-100 leading-relaxed mb-4 max-w-2xl">{t('about.aiDesc')}</p>
            <div className="flex flex-wrap gap-2">
              {[t('about.aiTag1'), t('about.aiTag2'), t('about.aiTag3')].map(tag => (
                <span key={tag} className="bg-white/20 border border-white/30 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── ЧОМУ CRYPTOMETRICS ── */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-5">{t('about.whyUs')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {WHY.map(({ icon, title, desc }) => (
            <div key={title} className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 dark:hover:border-indigo-500/30 transition-colors">
              <p className="text-3xl mb-3">{icon}</p>
              <h3 className="text-slate-900 dark:text-white font-semibold text-sm mb-1">{title}</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default About;
