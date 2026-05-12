import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { useTranslation } from 'react-i18next';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

// Auth — сторінка входу та реєстрації.
// Пропс isSignUp визначає який режим показувати.
function Auth({ isSignUp = false }) {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage]   = useState('');
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();

  // Зберігаємо дані користувача в Firestore при реєстрації
  const saveUserToDb = async (user, name) => {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        nickname: name,
        email:    user.email,
        photoURL: user.photoURL || '',
        createdAt: new Date(),
        updatedAt: new Date(),
      }, { merge: true });
    } catch (err) {
      console.error('Помилка збереження профілю:', err);
    }
  };

  // Обробка форми (вхід або реєстрація email/password)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (isSignUp) {
        if (!nickname.trim()) {
          setMessage(t('auth.errors.enterNickname'));
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: nickname });
        await saveUserToDb(cred.user, nickname);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate('/profile');
    } catch (err) {
      // Перекладаємо типові помилки Firebase на зрозумілі повідомлення
      if (err.code === 'auth/email-already-in-use')
        setMessage(t('auth.errors.emailInUse'));
      else if (err.code === 'auth/weak-password')
        setMessage(t('auth.errors.weakPassword'));
      else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password')
        setMessage(t('auth.errors.wrongCredentials'));
      else
        setMessage('❌ ' + err.message);
    } finally {
      // Завжди скидаємо стан завантаження (у тому числі при помилці)
      setLoading(false);
    }
  };

  // Вхід через Google (виправлено: finally завжди скидає loading)
  const handleGoogle = async () => {
    setLoading(true);
    setMessage('');
    try {
      const provider = new GoogleAuthProvider();
      const result   = await signInWithPopup(auth, provider);
      const name     = result.user.displayName || result.user.email.split('@')[0];
      await saveUserToDb(result.user, name);
      navigate('/profile');
    } catch (err) {
      // auth/popup-closed-by-user — користувач сам закрив вікно, не показуємо помилку
      // auth/cancelled-popup-request — аналогічно
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        setMessage(t('auth.errors.googleError') + err.message);
      }
    } finally {
      // Критично: скидаємо loading навіть якщо вікно закрито без входу
      setLoading(false);
    }
  };

  // Спільний стиль для input-полів
  const inputClass = `w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white
    placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm`;

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Логотип */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-600 text-white font-bold text-xl mb-3">
            ₿
          </div>
          <h1 className="text-2xl font-bold text-white">
            {isSignUp ? t('auth.createAccount') : t('auth.welcomeBack')}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {isSignUp ? t('auth.startManaging') : t('auth.signInToAccount')}
          </p>
        </div>

        {/* Картка форми */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl">

          {/* Google */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50 mb-5"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {isSignUp ? t('auth.signUpWithGoogle') : t('auth.signInWithGoogle')}
          </button>

          {/* Розділювач */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-slate-700" />
            <span className="text-slate-500 text-xs">{t('auth.orEmail')}</span>
            <div className="flex-1 h-px bg-slate-700" />
          </div>

          {/* Назва секції email/пароль */}
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4">
            {t('auth.signInWithEmail')}
          </p>

          {/* Форма */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">{t('auth.nickname')}</label>
                <input
                  id="nickname"
                  type="text"
                  value={nickname}
                  onChange={e => setNickname(e.target.value)}
                  placeholder={t('auth.nicknamePlaceholder')}
                  maxLength={30}
                  disabled={loading}
                  required={isSignUp}
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">{t('auth.email')}</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                disabled={loading}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">{t('auth.password')}</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                disabled={loading}
                required
                minLength={6}
                className={inputClass}
              />
            </div>

            {/* Повідомлення про помилку */}
            {message && (
              <p className="text-rose-400 text-sm text-center py-2 px-3 bg-rose-500/10 rounded-lg border border-rose-500/20">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 text-sm mt-2"
            >
              {loading ? t('common.loading') : isSignUp ? t('auth.signUp') : t('auth.signIn')}
            </button>
          </form>
        </div>

        {/* Перемикач між входом і реєстрацією */}
        <p className="text-center text-slate-400 text-sm mt-5">
          {isSignUp ? (
            <>{t('auth.alreadyHaveAccount')}{' '}<Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">{t('common.login')}</Link></>
          ) : (
            <>{t('auth.noAccount')}{' '}<Link to="/signup" className="text-indigo-400 hover:text-indigo-300 font-medium">{t('common.signup')}</Link></>
          )}
        </p>

      </div>
    </div>
  );
}

export default Auth;
