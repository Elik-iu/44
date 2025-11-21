import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './Admin.css';

/**
 * Страница администратора
 */
function Admin() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('services');
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Форма услуги
  const [serviceForm, setServiceForm] = useState({
    category_id: '',
    name: '',
    description: '',
    duration: '',
    price: '',
  });
  const [editingService, setEditingService] = useState(null);
  const [showServiceForm, setShowServiceForm] = useState(false);

  // Форма категории
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
  });
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin, activeTab]);

  /**
   * Загрузка данных в зависимости от активной вкладки
   */
  const loadData = async () => {
    if (activeTab === 'services') {
      await loadServices();
      await loadCategories();
    } else if (activeTab === 'categories') {
      await loadCategories();
    } else if (activeTab === 'users') {
      await loadUsers();
    }
  };

  /**
   * Загрузка услуг
   */
  const loadServices = async () => {
    try {
      setLoading(true);
      const response = await api.get('/services');
      setServices(response.data);
    } catch (error) {
      setError('Ошибка загрузки услуг');
      console.error('Ошибка загрузки услуг:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Загрузка категорий
   */
  const loadCategories = async () => {
    try {
      const response = await api.get('/services/categories/all');
      setCategories(response.data);
    } catch (error) {
      console.error('Ошибка загрузки категорий:', error);
    }
  };

  /**
   * Загрузка пользователей
   */
  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      setError('Ошибка загрузки пользователей');
      console.error('Ошибка загрузки пользователей:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Создание/обновление услуги
   */
  const saveService = async (e) => {
    e.preventDefault();
    setError('');

    if (!serviceForm.name || !serviceForm.price) {
      setError('Название и цена обязательны');
      return;
    }

    try {
      if (editingService) {
        await api.put(`/services/${editingService.id}`, serviceForm);
      } else {
        await api.post('/services', serviceForm);
      }
      setShowServiceForm(false);
      setEditingService(null);
      setServiceForm({
        category_id: '',
        name: '',
        description: '',
        duration: '',
        price: '',
      });
      loadServices();
    } catch (error) {
      setError(error.response?.data?.error || 'Ошибка сохранения услуги');
    }
  };

  /**
   * Удаление услуги
   */
  const deleteService = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить эту услугу?')) return;

    try {
      await api.delete(`/services/${id}`);
      loadServices();
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка удаления услуги');
    }
  };

  /**
   * Редактирование услуги
   */
  const editService = (service) => {
    setEditingService(service);
    setServiceForm({
      category_id: service.category_id || '',
      name: service.name,
      description: service.description || '',
      duration: service.duration || '',
      price: service.price,
    });
    setShowServiceForm(true);
  };

  /**
   * Создание/обновление категории
   */
  const saveCategory = async (e) => {
    e.preventDefault();
    setError('');

    if (!categoryForm.name) {
      setError('Название категории обязательно');
      return;
    }

    try {
      if (editingCategory) {
        await api.put(`/services/categories/${editingCategory.id}`, categoryForm);
      } else {
        await api.post('/services/categories', categoryForm);
      }
      setShowCategoryForm(false);
      setEditingCategory(null);
      setCategoryForm({
        name: '',
        description: '',
      });
      loadCategories();
      // Обновляем категории для формы услуг
      if (activeTab === 'services') {
        await loadServices();
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Ошибка сохранения категории');
    }
  };

  /**
   * Удаление категории
   */
  const deleteCategory = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить эту категорию? Услуги с этой категорией останутся без категории.')) return;

    try {
      await api.delete(`/services/categories/${id}`);
      loadCategories();
      // Обновляем услуги, если открыта вкладка услуг
      if (activeTab === 'services') {
        await loadServices();
      }
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка удаления категории');
    }
  };

  /**
   * Редактирование категории
   */
  const editCategory = (category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || '',
    });
    setShowCategoryForm(true);
  };

  /**
   * Удаление пользователя
   */
  const deleteUser = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя?')) return;

    try {
      await api.delete(`/users/${id}`);
      loadUsers();
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка удаления пользователя');
    }
  };

  if (!isAdmin) {
    return <div className="error">Доступ запрещен</div>;
  }

  return (
    <div className="container">
      <h1>Админ-панель</h1>

      <div className="admin-tabs">
        <button
          className={activeTab === 'services' ? 'active' : ''}
          onClick={() => setActiveTab('services')}
        >
          Управление услугами
        </button>
        <button
          className={activeTab === 'categories' ? 'active' : ''}
          onClick={() => setActiveTab('categories')}
        >
          Управление категориями
        </button>
        <button
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          Управление пользователями
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {activeTab === 'services' && (
        <div>
          <div className="admin-header">
            <h2>Услуги</h2>
            <button
              onClick={() => {
                setShowServiceForm(true);
                setEditingService(null);
                setServiceForm({
                  category_id: '',
                  name: '',
                  description: '',
                  duration: '',
                  price: '',
                });
              }}
              className="btn-primary"
            >
              Добавить услугу
            </button>
          </div>

          {showServiceForm && (
            <div className="admin-form-card">
              <h3>{editingService ? 'Редактировать услугу' : 'Добавить услугу'}</h3>
              <form onSubmit={saveService}>
                <div className="form-group">
                  <label>Категория:</label>
                  <select
                    value={serviceForm.category_id}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, category_id: e.target.value })
                    }
                  >
                    <option value="">Без категории</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Название: *</label>
                  <input
                    type="text"
                    value={serviceForm.name}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Описание:</label>
                  <textarea
                    value={serviceForm.description}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, description: e.target.value })
                    }
                    rows="3"
                  />
                </div>
                <div className="form-group">
                  <label>Длительность (мин):</label>
                  <input
                    type="number"
                    value={serviceForm.duration}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, duration: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Цена: *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={serviceForm.price}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, price: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    {editingService ? 'Сохранить' : 'Добавить'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowServiceForm(false);
                      setEditingService(null);
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="loading">Загрузка...</div>
          ) : (
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Категория</th>
                    <th>Цена</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => (
                    <tr key={service.id}>
                      <td>{service.id}</td>
                      <td>{service.name}</td>
                      <td>{service.category_name || 'Без категории'}</td>
                      <td>{service.price} ₽</td>
                      <td>
                        <button
                          onClick={() => editService(service)}
                          className="btn-edit"
                        >
                          Редактировать
                        </button>
                        <button
                          onClick={() => deleteService(service.id)}
                          className="btn-delete"
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'categories' && (
        <div>
          <div className="admin-header">
            <h2>Категории</h2>
            <button
              onClick={() => {
                setShowCategoryForm(true);
                setEditingCategory(null);
                setCategoryForm({
                  name: '',
                  description: '',
                });
              }}
              className="btn-primary"
            >
              Добавить категорию
            </button>
          </div>

          {showCategoryForm && (
            <div className="admin-form-card">
              <h3>{editingCategory ? 'Редактировать категорию' : 'Добавить категорию'}</h3>
              <form onSubmit={saveCategory}>
                <div className="form-group">
                  <label>Название: *</label>
                  <input
                    type="text"
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Описание:</label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, description: e.target.value })
                    }
                    rows="3"
                  />
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    {editingCategory ? 'Сохранить' : 'Добавить'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCategoryForm(false);
                      setEditingCategory(null);
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="loading">Загрузка...</div>
          ) : (
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Описание</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td>{category.id}</td>
                      <td>{category.name}</td>
                      <td>{category.description || '-'}</td>
                      <td>
                        <button
                          onClick={() => editCategory(category)}
                          className="btn-edit"
                        >
                          Редактировать
                        </button>
                        <button
                          onClick={() => deleteCategory(category.id)}
                          className="btn-delete"
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div>
          <h2>Пользователи</h2>
          {loading ? (
            <div className="loading">Загрузка...</div>
          ) : (
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Роль</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.id}</td>
                      <td>{user.full_name}</td>
                      <td>{user.email}</td>
                      <td>{user.phone || '-'}</td>
                      <td>{user.role}</td>
                      <td>
                        <button
                          onClick={() => deleteUser(user.id)}
                          className="btn-delete"
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Admin;

