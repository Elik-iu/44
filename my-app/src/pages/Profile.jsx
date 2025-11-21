import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './Profile.css';

/**
 * Страница личного кабинета
 */
function Profile() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('info');

  // Данные профиля
  const [full_name, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [default_address, setDefaultAddress] = useState('');

  // Изменение пароля
  const [old_password, setOldPassword] = useState('');
  const [new_password, setNewPassword] = useState('');
  const [confirm_password, setConfirmPassword] = useState('');

  useEffect(() => {
    loadUserData();
  }, []);

  /**
   * Загрузка данных пользователя
   */
  const loadUserData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/me');
      const userData = response.data;
      setFullName(userData.full_name || '');
      setEmail(userData.email || '');
      setPhone(userData.phone || '');
      setDefaultAddress(userData.default_address || '');
      setError('');
    } catch (error) {
      setError('Ошибка загрузки данных');
      console.error('Ошибка загрузки данных:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Обновление информации о пользователе
   */
  const updateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Валидация email
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Некорректный email');
      return;
    }

    try {
      const response = await api.put('/users/me', {
        full_name,
        email,
        phone,
        default_address,
      });
      updateUser(response.data);
      setSuccess('Данные успешно обновлены');
    } catch (error) {
      setError(error.response?.data?.error || 'Ошибка обновления данных');
    }
  };

  /**
   * Изменение пароля
   */
  const changePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!old_password || !new_password) {
      setError('Все поля обязательны');
      return;
    }

    if (new_password.length < 6) {
      setError('Новый пароль должен быть не менее 6 символов');
      return;
    }

    if (new_password !== confirm_password) {
      setError('Пароли не совпадают');
      return;
    }

    try {
      await api.put('/users/me/password', {
        old_password,
        new_password,
      });
      setSuccess('Пароль успешно изменен');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setError(error.response?.data?.error || 'Ошибка изменения пароля');
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  return (
    <div className="container">
      <h1>Личный кабинет</h1>

      <div className="profile-tabs">
        <button
          className={activeTab === 'info' ? 'active' : ''}
          onClick={() => setActiveTab('info')}
        >
          Личная информация
        </button>
        <button
          className={activeTab === 'password' ? 'active' : ''}
          onClick={() => setActiveTab('password')}
        >
          Изменить пароль
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {activeTab === 'info' && (
        <div className="profile-card">
          <h2>Личная информация</h2>
          <form onSubmit={updateProfile}>
            <div className="form-group">
              <label htmlFor="full_name">Полное имя:</label>
              <input
                type="text"
                id="full_name"
                value={full_name}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email:</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Телефон:</label>
              <input
                type="tel"
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="default_address">Адрес по умолчанию:</label>
              <input
                type="text"
                id="default_address"
                value={default_address}
                onChange={(e) => setDefaultAddress(e.target.value)}
                placeholder="Введите адрес по умолчанию"
              />
            </div>
            <button type="submit" className="btn-primary">
              Сохранить изменения
            </button>
          </form>
        </div>
      )}

      {activeTab === 'password' && (
        <div className="profile-card">
          <h2>Изменение пароля</h2>
          <form onSubmit={changePassword}>
            <div className="form-group">
              <label htmlFor="old_password">Текущий пароль:</label>
              <input
                type="password"
                id="old_password"
                value={old_password}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="new_password">Новый пароль:</label>
              <input
                type="password"
                id="new_password"
                value={new_password}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirm_password">Подтвердите новый пароль:</label>
              <input
                type="password"
                id="confirm_password"
                value={confirm_password}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <button type="submit" className="btn-primary">
              Изменить пароль
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default Profile;





