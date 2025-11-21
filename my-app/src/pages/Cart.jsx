import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './Cart.css';

/**
 * Страница корзины
 */
function Cart() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [orderLoading, setOrderLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadCart();
  }, [isAuthenticated, navigate]);

  /**
   * Загрузка корзины
   */
  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await api.get('/cart');
      setCart(response.data);
      setError('');
    } catch (error) {
      setError('Ошибка загрузки корзины');
      console.error('Ошибка загрузки корзины:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Обновление количества товара
   */
  const updateQuantity = async (cartItemId, newQuantity) => {
    if (newQuantity < 1) {
      removeItem(cartItemId);
      return;
    }

    try {
      await api.put(`/cart/${cartItemId}`, { quantity: newQuantity });
      loadCart();
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка обновления количества');
    }
  };

  /**
   * Удаление товара из корзины
   */
  const removeItem = async (cartItemId) => {
    try {
      await api.delete(`/cart/${cartItemId}`);
      loadCart();
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка удаления');
    }
  };

  /**
   * Оформление заказа
   */
  const createOrder = async (e) => {
    e.preventDefault();
    setError('');

    // Валидация
    if (!deliveryAddress || !deliveryDate) {
      setError('Адрес доставки и дата обязательны');
      return;
    }

    // Проверка даты
    const deliveryDateObj = new Date(deliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (deliveryDateObj < today) {
      setError('Дата доставки не может быть меньше текущей даты');
      return;
    }

    try {
      setOrderLoading(true);
      await api.post('/orders', {
        delivery_address: deliveryAddress,
        delivery_date: deliveryDate,
      });
      setShowOrderForm(false);
      setDeliveryAddress('');
      setDeliveryDate('');
      loadCart();
      alert('Заказ успешно оформлен!');
      navigate('/orders');
    } catch (error) {
      setError(error.response?.data?.error || 'Ошибка оформления заказа');
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Загрузка корзины...</div>;
  }

  // Установка минимальной даты (сегодня)
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="container">
      <h1>Корзина</h1>

      {error && <div className="error">{error}</div>}

      {cart.items.length === 0 ? (
        <div className="empty-cart">
          <p>Корзина пуста</p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Перейти в каталог
          </button>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cart.items.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <h3>{item.service_name}</h3>
                  <p className="cart-item-category">{item.category_name}</p>
                  <p className="cart-item-description">{item.service_description}</p>
                  <div className="cart-item-meta">
                    <span>⏱ {item.service_duration} мин</span>
                    <span className="cart-item-price">{item.service_price} ₽</span>
                  </div>
                </div>
                <div className="cart-item-controls">
                  <div className="quantity-controls">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="quantity-btn"
                    >
                      -
                    </button>
                    <span className="quantity">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="quantity-btn"
                    >
                      +
                    </button>
                  </div>
                  <div className="cart-item-total">
                    {(item.service_price * item.quantity).toFixed(2)} ₽
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="remove-btn"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="cart-total">
              <h2>Итого: {cart.total.toFixed(2)} ₽</h2>
            </div>
            <button
              onClick={() => setShowOrderForm(true)}
              className="btn-primary btn-large"
            >
              Оформить заказ
            </button>
          </div>

          {showOrderForm && (
            <div className="order-form-overlay">
              <div className="order-form-card">
                <h2>Оформление заказа</h2>
                <form onSubmit={createOrder}>
                  <div className="form-group">
                    <label htmlFor="delivery_address">Адрес доставки: *</label>
                    <input
                      type="text"
                      id="delivery_address"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      required
                      disabled={orderLoading}
                      placeholder="Введите адрес доставки"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="delivery_date">Дата доставки: *</label>
                    <input
                      type="date"
                      id="delivery_date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      min={today}
                      required
                      disabled={orderLoading}
                    />
                  </div>
                  {error && <div className="error">{error}</div>}
                  <div className="form-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setShowOrderForm(false);
                        setError('');
                      }}
                      className="btn-secondary"
                      disabled={orderLoading}
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={orderLoading}
                    >
                      {orderLoading ? 'Оформление...' : 'Оформить заказ'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Cart;

