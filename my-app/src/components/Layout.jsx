import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

/**
 * Компонент макета приложения с навигацией
 */
function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="layout">
      <header className="header">
        <div className="container">
          <Link to="/" className="logo">
            🚕 Такси Сервис
          </Link>
          <nav className="nav">
            <Link to="/">Каталог</Link>
            {user ? (
              <>
                <Link to="/cart">Корзина</Link>
                <Link to="/orders">Мои заказы</Link>
                <Link to="/profile">Личный кабинет</Link>
                {isAdmin && <Link to="/admin">Админ-панель</Link>}
                <button onClick={handleLogout} className="logout-btn">
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Войти</Link>
                <Link to="/register">Регистрация</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        <div className="container">
          <p>&copy; 2024 Такси Сервис. Все права защищены.</p>
        </div>
      </footer>
    </div>
  );
}

export default Layout;

