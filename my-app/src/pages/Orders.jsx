import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './Orders.css';

/**
 * Страница списка заказов
 */
function Orders() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    loadOrders();
  }, [isAuthenticated]);

  /**
   * Загрузка заказов
   */
  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get('/orders');
      setOrders(response.data);
      setError('');
    } catch (error) {
      setError('Ошибка загрузки заказов');
      console.error('Ошибка загрузки заказов:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Получение статуса на русском
   */
  const getStatusText = (status) => {
    const statusMap = {
      pending: 'Ожидает',
      confirmed: 'Подтвержден',
      in_progress: 'В процессе',
      completed: 'Завершен',
      cancelled: 'Отменен',
    };
    return statusMap[status] || status;
  };

  /**
   * Получение цвета статуса
   */
  const getStatusColor = (status) => {
    const colorMap = {
      pending: '#ffa500',
      confirmed: '#2196F3',
      in_progress: '#9c27b0',
      completed: '#4caf50',
      cancelled: '#f44336',
    };
    return colorMap[status] || '#666';
  };

  if (loading) {
    return <div className="loading">Загрузка заказов...</div>;
  }

  return (
    <div className="container">
      <h1>{isAdmin ? 'Все заказы' : 'Мои заказы'}</h1>

      {error && <div className="error">{error}</div>}

      {orders.length === 0 ? (
        <div className="empty-orders">
          <p>Заказов пока нет</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-header">
                <div>
                  <h3>Заказ №{order.id}</h3>
                  {isAdmin && (
                    <p className="order-user">
                      Пользователь: {order.user_name} ({order.user_email})
                    </p>
                  )}
                </div>
                <div
                  className="order-status"
                  style={{ backgroundColor: getStatusColor(order.status) }}
                >
                  {getStatusText(order.status)}
                </div>
              </div>

              <div className="order-info">
                <p>
                  <strong>Адрес доставки:</strong> {order.delivery_address}
                </p>
                <p>
                  <strong>Дата доставки:</strong>{' '}
                  {new Date(order.delivery_date).toLocaleDateString('ru-RU')}
                </p>
                <p>
                  <strong>Дата заказа:</strong>{' '}
                  {new Date(order.created_at).toLocaleDateString('ru-RU')}
                </p>
              </div>

              <div className="order-items">
                <h4>Услуги:</h4>
                {order.items?.map((item) => (
                  <div key={item.id} className="order-item">
                    <span>{item.service_name}</span>
                    <span>
                      {item.quantity} × {item.price} ₽ ={' '}
                      {(item.quantity * item.price).toFixed(2)} ₽
                    </span>
                  </div>
                ))}
              </div>

              <div className="order-total">
                <strong>Итого: {order.total_amount.toFixed(2)} ₽</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Orders;





