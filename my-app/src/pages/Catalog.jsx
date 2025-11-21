import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './Catalog.css';

/**
 * Страница каталога услуг
 */
function Catalog() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadCategories();
    loadServices();
  }, [selectedCategory, minPrice, maxPrice]);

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
   * Загрузка услуг с фильтрами
   */
  const loadServices = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedCategory) params.category_id = selectedCategory;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;

      const response = await api.get('/services', { params });
      setServices(response.data);
      setError('');
    } catch (error) {
      setError('Ошибка загрузки услуг');
      console.error('Ошибка загрузки услуг:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Добавление услуги в корзину
   */
  const addToCart = async (serviceId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await api.post('/cart/add', { service_id: serviceId, quantity: 1 });
      alert('Услуга добавлена в корзину');
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка добавления в корзину');
    }
  };

  /**
   * Переход к деталям услуги
   */
  const viewDetails = (serviceId) => {
    navigate(`/services/${serviceId}`);
  };

  if (loading) {
    return <div className="loading">Загрузка каталога...</div>;
  }

  return (
    <div className="container">
      <h1>Каталог услуг</h1>

      {/* Фильтры */}
      <div className="filters">
        <div className="filter-group">
          <label>Категория:</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">Все категории</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Цена от:</label>
          <input
            type="number"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className="filter-group">
          <label>Цена до:</label>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="10000"
          />
        </div>
        <button onClick={() => { setSelectedCategory(''); setMinPrice(''); setMaxPrice(''); }}>
          Сбросить
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {/* Список услуг */}
      <div className="services-grid">
        {services.length === 0 ? (
          <p>Услуги не найдены</p>
        ) : (
          services.map((service) => (
            <div key={service.id} className="service-card">
              <div className="service-category">{service.category_name || 'Без категории'}</div>
              <h3>{service.name}</h3>
              <p className="service-description">{service.description}</p>
              <div className="service-info">
                <span>⏱ {service.duration} мин</span>
                <span className="service-price">{service.price} ₽</span>
              </div>
              <div className="service-actions">
                <button onClick={() => viewDetails(service.id)} className="btn-secondary">
                  Подробнее
                </button>
                <button onClick={() => addToCart(service.id)} className="btn-primary">
                  В корзину
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Catalog;

