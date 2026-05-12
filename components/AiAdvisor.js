import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

// AiAdvisor — чат-інтерфейс з реальною нейромережею LLaMA 3.3 (Groq API).
// Показує відповіді у вигляді chat bubbles, підтримує кілька повідомлень у сесії.
function AiAdvisor({ portfolioSummary }) {
  const { t } = useTranslation();
  const [messages, setMessages]   = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const messagesEndRef            = useRef(null);

  // Поточна мова для промту
  const lang = i18n.language?.startsWith('uk') ? 'Ukrainian' : 'English';

  // Автоскрол до останнього повідомлення
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const generateAnalysis = async () => {
    const apiKey = process.env.REACT_APP_GROQ_API_KEY;
    if (!apiKey) { setError(t('analytics.aiErrorNoKey')); return; }
    if (!portfolioSummary) return;

    setLoading(true);
    setError('');

    try {
      const userContent = `Portfolio data:\n${portfolioSummary}\n\nRespond in ${lang}. Provide 2-3 concise, professional recommendations.`;

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `You are a professional crypto financial analyst. Analyze the portfolio and give 2-3 short, professional recommendations on diversification and risk management. Format as bullet points starting with •. Be concise and actionable. Always respond in ${lang}.`,
            },
            { role: 'user', content: userContent },
          ],
          max_tokens: 512,
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || '';

      setMessages(prev => [...prev, {
        id:        Date.now(),
        text,
        timestamp: new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }),
      }]);
    } catch (err) {
      setError(`${t('analytics.aiError')}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const isFirst = messages.length === 0;

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col overflow-hidden h-full">

      {/* ── Заголовок чату ── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-indigo-50 to-cyan-50 dark:from-indigo-900/20 dark:to-cyan-900/20 shrink-0">
        <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-lg shrink-0">🤖</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{t('analytics.aiTitle')}</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-xs text-slate-500 dark:text-slate-400">LLaMA 3.3 · Groq API</p>
          </div>
        </div>
      </div>

      {/* ── Область повідомлень ── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ minHeight: '320px', maxHeight: '60vh' }}>

        {/* Заглушка коли немає повідомлень */}
        {isFirst && !loading && !error && (
          <div className="flex flex-col items-center justify-center h-full text-center py-6">
            <p className="text-5xl mb-3">💡</p>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t('analytics.aiTitle')}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-48 leading-relaxed">
              {t('analytics.aiPrompt')}
            </p>
          </div>
        )}

        {/* Бульбашки повідомлень */}
        {messages.map((msg, idx) => (
          <div key={msg.id} className="flex flex-col gap-1">
            {/* Мітка часу */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs shrink-0">🤖</div>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                Groq AI {idx > 0 ? `· ${t('analytics.aiRefreshLabel')} ${idx + 1}` : ''} · {msg.timestamp}
              </span>
            </div>
            {/* Bubble */}
            <div className="ml-8">
              <div className="bg-indigo-600 text-white text-sm rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm inline-block max-w-full">
                <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
              </div>
            </div>
          </div>
        ))}

        {/* Typing індикатор */}
        {loading && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs shrink-0">🤖</div>
              <span className="text-xs text-slate-400 dark:text-slate-500">{t('analytics.aiGenerating')}</span>
            </div>
            <div className="ml-8">
              <div className="bg-slate-100 dark:bg-slate-700 rounded-2xl rounded-tl-sm px-4 py-3 inline-flex gap-1.5 items-center">
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        {/* Помилка */}
        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-xs">
            ⚠️ {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Кнопки дії ── */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 shrink-0 mt-auto">
        <button
          onClick={generateAnalysis}
          disabled={loading || !portfolioSummary}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {t('analytics.aiGenerating')}
            </>
          ) : isFirst ? (
            <>✨ {t('analytics.aiGenerate')}</>
          ) : (
            <>🔄 {t('analytics.aiRefresh')}</>
          )}
        </button>
      </div>
    </div>
  );
}

export default AiAdvisor;
