import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { auth, db } from './firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

// Компоненти розкладки
import Layout       from './components/Layout';
import PrivateRoute from './components/PrivateRoute';

// Сторінки
import Home            from './components/Home';
import About           from './components/About';
import Portfolio       from './components/Portfolio';
import Analytics       from './components/Analytics';
import Assets          from './components/Assets';
import Market          from './components/Market';
import MarketOverview  from './components/MarketOverview';
import Help            from './components/Help';
import Profile         from './components/Profile';
import History         from './components/History';
import Auth            from './components/Auth';

function App() {
  // --- Стани компонента ---
  const [currentUser, setCurrentUser] = useState(null);  // поточний авторизований користувач
  const [loading, setLoading]         = useState(true);   // очікуємо відповідь Firebase при старті
  const [portfolio, setPortfolio]     = useState([]);     // дані портфеля з Firestore

  // Зчитуємо збережену тему з localStorage (за замовчуванням — темна)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  // --- Ефект: застосовуємо тему при кожній її зміні ---
  useEffect(() => {
    if (isDarkMode) {
      // Tailwind читає клас 'dark' на <html> для перемикання теми
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // Зберігаємо вибір між сесіями
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // --- Перемикання теми ---
  const toggleTheme = () => setIsDarkMode(prev => !prev);

  // --- Ефект: стежимо за станом авторизації (Firebase Auth) ---
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // --- Ефект: завантажуємо портфель в реальному часі з Firestore ---
  useEffect(() => {
    if (!currentUser) {
      setPortfolio([]);
      return;
    }
    const q = query(
      collection(db, 'portfolio'),
      where('userId', '==', currentUser.uid)
    );
    const unsubscribeDb = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      items.sort((a, b) => b.savedAt - a.savedAt);
      setPortfolio(items);
    });
    return () => unsubscribeDb();
  }, [currentUser]);

  // --- Вихід з акаунту ---
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Помилка при виході:', error.message);
    }
  };

  // --- Екран завантаження (Firebase перевіряє сесію) ---
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-300 text-lg font-medium">Завантаження...</p>
        </div>
      </div>
    );
  }

  // Спільні пропси для приватних сторінок
  const privateProps = { currentUser, portfolio };

  return (
    <Router>
      <Routes>
        {/* Сторінки авторизації — без розкладки */}
        <Route path="/login"  element={<Auth isSignUp={false} />} />
        <Route path="/signup" element={<Auth isSignUp={true}  />} />

        {/* Всі інші маршрути — з розкладкою (Header + Sidebar) */}
        <Route
          path="/*"
          element={
            <Layout
              currentUser={currentUser}
              onLogout={handleLogout}
              isDarkMode={isDarkMode}
              onToggleTheme={toggleTheme}
            >
              <Routes>
                {/* Публічні маршрути */}
                <Route path="/"                element={<Home currentUser={currentUser} />} />
                <Route path="/about"           element={<About currentUser={currentUser} />} />
                <Route path="/market"          element={<Market />} />
                <Route path="/market-overview" element={<MarketOverview currentUser={currentUser} />} />
                <Route path="/help"            element={<Help />} />

                {/* Приватні маршрути — тільки після авторизації */}
                <Route path="/portfolio" element={
                  <PrivateRoute currentUser={currentUser}>
                    <Portfolio {...privateProps} />
                  </PrivateRoute>
                } />
                <Route path="/analytics" element={
                  <PrivateRoute currentUser={currentUser}>
                    <Analytics {...privateProps} />
                  </PrivateRoute>
                } />
                <Route path="/assets" element={
                  <PrivateRoute currentUser={currentUser}>
                    <Assets {...privateProps} />
                  </PrivateRoute>
                } />
                <Route path="/history" element={
                  <PrivateRoute currentUser={currentUser}>
                    <History {...privateProps} />
                  </PrivateRoute>
                } />
                <Route path="/profile" element={
                  <PrivateRoute currentUser={currentUser}>
                    <Profile currentUser={currentUser} />
                  </PrivateRoute>
                } />
              </Routes>
            </Layout>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;