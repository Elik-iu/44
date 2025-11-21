import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import './ServiceDetails.css';

/**
 * Страница детальной информации об услуге
 */
function ServiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, isAdmin } = useAuth();
  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    loadService();
    loadReviews();
  }, [id]);

  /**
   * Загрузка информации об услуге
   */
  const loadService = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/services/${id}`);
      setService(response.data);
      setReviews(response.data.reviews || []);
      setError('');
    } catch (error) {
      setError('Услуга не найдена');
      console.error('Ошибка загрузки услуги:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Загрузка отзывов
   */
  const loadReviews = async () => {
    try {
      const response = await api.get(`/reviews/service/${id}`);
      setReviews(response.data);
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
    }
  };

  /**
   * Добавление услуги в корзину
   */
  const addToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await api.post('/cart/add', { service_id: id, quantity: 1 });
      alert('Услуга добавлена в корзину');
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка добавления в корзину');
    }
  };

  /**
   * Отправка отзыва
   */
  const submitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await api.post('/reviews', {
        service_id: id,
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewComment('');
      setShowReviewForm(false);
      loadReviews();
      alert('Отзыв добавлен');
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка добавления отзыва');
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error || !service) {
    return <div className="error">{error || 'Услуга не найдена'}</div>;
  }

  return (
    <div className="container">
      <button onClick={() => navigate(-1)} className="back-btn">
        ← Назад
      </button>

      <div className="service-details">
        <div className="service-header">
          <div className="service-category">{service.category_name || 'Без категории'}</div>
          <h1>{service.name}</h1>
          <p className="service-description">{service.description}</p>
          <div className="service-meta">
            <span>⏱ Длительность: {service.duration} мин</span>
            <span className="service-price">{service.price} ₽</span>
          </div>
          <button onClick={addToCart} className="btn-primary">
            Добавить в корзину
          </button>
        </div>

        <div className="reviews-section">
          <h2>Отзывы ({reviews.length})</h2>

          {isAuthenticated && (
            <button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="btn-secondary"
            >
              {showReviewForm ? 'Отменить' : 'Оставить отзыв'}
            </button>
          )}

          {showReviewForm && (
            <form onSubmit={submitReview} className="review-form">
              <div className="form-group">
                <label>Оценка:</label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                >
                  <option value={5}>5 - Отлично</option>
                  <option value={4}>4 - Хорошо</option>
                  <option value={3}>3 - Удовлетворительно</option>
                  <option value={2}>2 - Плохо</option>
                  <option value={1}>1 - Очень плохо</option>
                </select>
              </div>
              <div className="form-group">
                <label>Комментарий:</label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows="4"
                  placeholder="Оставьте ваш отзыв..."
                />
              </div>
              <button type="submit" className="btn-primary">
                Отправить отзыв
              </button>
            </form>
          )}

          <div className="reviews-list">
            {reviews.length === 0 ? (
              <p>Пока нет отзывов</p>
            ) : (
              reviews.map((review) => (
                <div key={review.id} className="review-card">
                  <div className="review-header">
                    <span className="review-author">{review.user_name || 'Аноним'}</span>
                    <span className="review-rating">
                      {'⭐'.repeat(review.rating)}
                    </span>
                    <span className="review-date">
                      {new Date(review.created_at).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  {review.comment && <p className="review-comment">{review.comment}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ServiceDetails;

