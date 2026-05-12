import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

// PrivateRoute — обгортка для захищених маршрутів.
// Якщо користувач не авторизований — перенаправляємо на /login,
// зберігаючи адресу куди хотів потрапити (state.from) для редиректу після входу.
function PrivateRoute({ currentUser, children }) {
  const location = useLocation();

  if (!currentUser) {
    // Передаємо поточний шлях — після логіну можна буде повернутись
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default PrivateRoute;
