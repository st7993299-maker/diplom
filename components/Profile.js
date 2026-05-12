import React, { useState, useEffect, useRef } from 'react';
import { auth } from '../firebase';
import { useTranslation } from 'react-i18next';
import {
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendEmailVerification,
} from 'firebase/auth';

// Profile — сторінка профілю користувача.
// Відображає інформацію про акаунт, статус верифікації і форми зміни email/паролю через Firebase Auth.
function Profile({ currentUser }) {
  const { t } = useTranslation();
  const [avatarUrl, setAvatarUrl] = useState('');
  const avatarRef = useRef(null);

  // --- Стан форми зміни email ---
  const [emailForm, setEmailForm] = useState({ currentPass: '', newEmail: '' });
  const [emailStatus, setEmailStatus] = useState(null); // { type: 'success'|'error', msg: '' }
  const [emailLoading, setEmailLoading] = useState(false);

  // --- Стан форми зміни паролю ---
  const [passForm, setPassForm] = useState({ currentPass: '', newPass: '', confirmPass: '' });
  const [passStatus, setPassStatus] = useState(null);
  const [passLoading, setPassLoading] = useState(false);

  // Завантажуємо аватар з localStorage (зберігається локально на пристрої)
  useEffect(() => {
    if (currentUser) {
      const saved = localStorage.getItem(`avatar_${currentUser.uid}`);
      if (saved) setAvatarUrl(saved);
    }
  }, [currentUser]);

  // Завантаження аватару — конвертуємо файл у base64 і зберігаємо в localStorage
  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !currentUser) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(reader.result);
      localStorage.setItem(`avatar_${currentUser.uid}`, reader.result);
    };
    reader.readAsDataURL(file);
  };

  // --- Повторна аутентифікація (потрібна для зміни email/паролю) ---
  const reauthenticate = async (currentPassword) => {
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
  };

  // --- Зміна email ---
  const handleEmailChange = async (e) => {
    e.preventDefault();
    setEmailStatus(null);

    const { currentPass, newEmail } = emailForm;
    if (!newEmail || !currentPass) {
      setEmailStatus({ type: 'error', msg: t('profile.errFillAll') });
      return;
    }
    if (newEmail === currentUser.email) {
      setEmailStatus({ type: 'error', msg: t('profile.errSameEmail') });
      return;
    }

    setEmailLoading(true);
    try {
      // Спочатку re-аутентифікуємо користувача
      await reauthenticate(currentPass);
      // Оновлюємо email через Firebase Auth
      await updateEmail(auth.currentUser, newEmail);
      // Надсилаємо лист підтвердження на новий email
      await sendEmailVerification(auth.currentUser);
      setEmailStatus({
        type: 'success',
        msg: t('profile.emailChanged', { email: newEmail }),
      });
      setEmailForm({ currentPass: '', newEmail: '' });
    } catch (err) {
      // Перекладаємо коди помилок Firebase
      const msg = firebaseErrorMsg(err.code, t);
      setEmailStatus({ type: 'error', msg });
    } finally {
      setEmailLoading(false);
    }
  };

  // --- Зміна паролю ---
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassStatus(null);

    const { currentPass, newPass, confirmPass } = passForm;
    if (!currentPass || !newPass || !confirmPass) {
      setPassStatus({ type: 'error', msg: t('profile.errFillAll') });
      return;
    }
    if (newPass !== confirmPass) {
      setPassStatus({ type: 'error', msg: t('profile.errPasswordMismatch') });
      return;
    }
    if (newPass.length < 6) {
      setPassStatus({ type: 'error', msg: t('profile.errWeakPassword') });
      return;
    }

    setPassLoading(true);
    try {
      // Спочатку re-аутентифікуємо, потім змінюємо пароль
      await reauthenticate(currentPass);
      await updatePassword(auth.currentUser, newPass);
      setPassStatus({ type: 'success', msg: t('profile.passwordChanged') });
      setPassForm({ currentPass: '', newPass: '', confirmPass: '' });
    } catch (err) {
      const msg = firebaseErrorMsg(err.code, t);
      setPassStatus({ type: 'error', msg });
    } finally {
      setPassLoading(false);
    }
  };

  // Розраховуємо рівень безпеки (імітація): High якщо email підтверджено, Medium — ні
  const securityLevel = currentUser?.emailVerified ? 'High' : 'Medium';
  const securityColor = securityLevel === 'High'
    ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-amber-600 dark:text-amber-400';
  const securityBg = securityLevel === 'High'
    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
    : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30';

  // Дата реєстрації з Firebase метаданих
  const registrationDate = currentUser?.metadata?.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleDateString('uk-UA', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : '—';

  // Дата останнього входу
  const lastSignInDate = currentUser?.metadata?.lastSignInTime
    ? new Date(currentUser.metadata.lastSignInTime).toLocaleDateString('uk-UA', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : '—';

  const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || t('common.profile');

  // Визначаємо провайдер авторизації (перекладено через i18n)
  const provider = currentUser?.providerData?.[0]?.providerId === 'google.com'
    ? t('profile.providerGoogle')
    : t('profile.providerEmail');

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-slate-400 text-lg mb-2">{t('profile.authRequired')}</p>
          <p className="text-slate-500 text-sm">{t('profile.loginToView')}</p>
        </div>
      </div>
    );
  }

  return (
    // Повна ширина контейнера, як на інших сторінках (без max-w обмеження)
    <div className="space-y-6 w-full">

      {/* ===== Шапка профілю ===== */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 flex items-center gap-5">

        {/* Аватар з можливістю завантаження */}
        <div
          className="relative cursor-pointer group shrink-0"
          onClick={() => avatarRef.current?.click()}
          title={t('profile.changeAvatar') || '📷'}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="Аватар" className="w-20 h-20 rounded-full object-cover border-2 border-slate-200 dark:border-slate-600 group-hover:border-indigo-500 transition-colors" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-indigo-600/20 border-2 border-slate-200 dark:border-slate-600 group-hover:border-indigo-500 flex items-center justify-center transition-colors">
              <span className="text-3xl">👤</span>
            </div>
          )}
          {/* Overlay «змінити» */}
          <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-white text-xs font-medium">📷</span>
          </div>
          <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
        </div>

        {/* Ім'я та статус */}
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white truncate">{displayName}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5 truncate">{currentUser.email}</p>
          <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            {t('profile.activeAccount')}
          </span>
        </div>
      </div>

      {/* Нижня секція: дві колонки на великих екранах */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Ліва колонка */}
        <div className="space-y-6">

          {/* ===== Інформація про акаунт ===== */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              {t('profile.accountInfo')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: t('profile.email'),            value: currentUser.email },
                { label: t('profile.loginProvider'),    value: provider },
                { label: t('profile.registrationDate'), value: registrationDate },
                { label: t('profile.lastLogin'),        value: lastSignInDate },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                  <p className="text-slate-400 dark:text-slate-500 text-xs mb-0.5">{label}</p>
                  <p className="text-slate-900 dark:text-white font-medium text-sm truncate">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ===== Статус акаунту ===== */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              {t('profile.accountStatus')}
            </h2>

            {/* Статус верифікації */}
            <div className={`flex items-center justify-between p-3 rounded-xl border mb-3 ${currentUser?.emailVerified
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
              : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-lg">{currentUser?.emailVerified ? '✅' : '⚠️'}</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('profile.verification')}</span>
              </div>
              <span className={`text-xs font-bold ${currentUser?.emailVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {currentUser?.emailVerified ? t('profile.verified') : t('profile.notVerified')}
              </span>
            </div>

            {/* Рівень безпеки */}
            <div className={`flex items-center justify-between p-3 rounded-xl border mb-3 ${securityBg}`}>
              <div className="flex items-center gap-2">
                <span className="text-lg">🛡️</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('profile.securityLevel')}</span>
              </div>
              <span className={`text-xs font-bold ${securityColor}`}>{securityLevel}</span>
            </div>

            {/* Тип підписки */}
            <div className="flex items-center justify-between p-3 rounded-xl border bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">💎</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('profile.subscription')}</span>
              </div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Free Tier</span>
            </div>

            {/* Блок активності */}
            <div className="mt-4">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                {t('profile.activity')}
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 dark:text-slate-400">{t('profile.registrationDate')}</span>
                  <span className="text-slate-900 dark:text-white font-medium">{registrationDate}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 dark:text-slate-400">{t('profile.lastLogin')}</span>
                  <span className="text-slate-900 dark:text-white font-medium">{lastSignInDate}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 dark:text-slate-400">{t('profile.loginProvider')}</span>
                  <span className="text-slate-900 dark:text-white font-medium">{provider}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Права колонка — Налаштування акаунту */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            {t('profile.accountSettings')}
          </h2>

          {/* --- Форма зміни email --- */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
              {t('profile.changeEmail')}
            </h3>
            <form onSubmit={handleEmailChange} className="space-y-3">
              {/* Поточний пароль для підтвердження */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('profile.currentPassword')}
                </label>
                <input
                  type="password"
                  value={emailForm.currentPass}
                  onChange={e => setEmailForm(f => ({ ...f, currentPass: e.target.value }))}
                  placeholder={t('profile.currentPasswordPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              {/* Новий email */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('profile.newEmail')}
                </label>
                <input
                  type="email"
                  value={emailForm.newEmail}
                  onChange={e => setEmailForm(f => ({ ...f, newEmail: e.target.value }))}
                  placeholder={t('profile.newEmailPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>

              {/* Повідомлення про результат */}
              {emailStatus && (
                <p className={`text-xs px-3 py-2 rounded-lg ${
                  emailStatus.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                }`}>
                  {emailStatus.type === 'success' ? '✅ ' : '❌ '}{emailStatus.msg}
                </p>
              )}

              <button
                type="submit"
                disabled={emailLoading}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors flex items-center gap-2"
              >
                {emailLoading ? <Spinner /> : null}
                {emailLoading ? t('profile.saving') : t('profile.saveEmail')}
              </button>
            </form>
          </div>

          {/* --- Форма зміни паролю --- */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
              {t('profile.changePassword')}
            </h3>
            <form onSubmit={handlePasswordChange} className="space-y-3">
              {/* Поточний пароль */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('profile.currentPassword')}
                </label>
                <input
                  type="password"
                  value={passForm.currentPass}
                  onChange={e => setPassForm(f => ({ ...f, currentPass: e.target.value }))}
                  placeholder={t('profile.currentPasswordPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              {/* Новий пароль */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('profile.newPassword')}
                </label>
                <input
                  type="password"
                  value={passForm.newPass}
                  onChange={e => setPassForm(f => ({ ...f, newPass: e.target.value }))}
                  placeholder={t('profile.newPasswordPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              {/* Підтвердження нового паролю */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('profile.confirmPassword')}
                </label>
                <input
                  type="password"
                  value={passForm.confirmPass}
                  onChange={e => setPassForm(f => ({ ...f, confirmPass: e.target.value }))}
                  placeholder={t('profile.confirmPasswordPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>

              {/* Повідомлення про результат */}
              {passStatus && (
                <p className={`text-xs px-3 py-2 rounded-lg ${
                  passStatus.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                }`}>
                  {passStatus.type === 'success' ? '✅ ' : '❌ '}{passStatus.msg}
                </p>
              )}

              <button
                type="submit"
                disabled={passLoading}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors flex items-center gap-2"
              >
                {passLoading ? <Spinner /> : null}
                {passLoading ? t('profile.saving') : t('profile.changePasswordBtn')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// Спінер — індикатор завантаження в кнопці
function Spinner() {
  return (
    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
  );
}

// Перекладаємо коди помилок Firebase через i18n
function firebaseErrorMsg(code, t) {
  const map = {
    'auth/wrong-password':         t('profile.fbWrongPassword'),
    'auth/invalid-credential':     t('profile.fbInvalidCredential'),
    'auth/email-already-in-use':   t('profile.fbEmailInUse'),
    'auth/invalid-email':          t('profile.fbInvalidEmail'),
    'auth/requires-recent-login':  t('profile.fbRecentLogin'),
    'auth/weak-password':          t('profile.fbWeakPassword'),
    'auth/too-many-requests':      t('profile.fbTooManyRequests'),
    'auth/network-request-failed': t('profile.fbNetworkFailed'),
    'auth/operation-not-allowed':  t('profile.fbNotAllowed'),
  };
  return map[code] || `${t('profile.fbGenericError')}${code}`;
}

export default Profile;
