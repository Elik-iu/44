import express from 'express';
import { dbAll, dbGet, dbRun } from '../database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * Получение всех отзывов для услуги с информацией о пользователях (JOIN запрос)
 */
router.get('/service/:serviceId', async (req, res) => {
  try {
    const { serviceId } = req.params;
    
    const reviews = await dbAll(`
      SELECT 
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        u.id as user_id,
        u.full_name as user_name,
        u.email as user_email
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.service_id = $1
      ORDER BY r.created_at DESC
    `, [serviceId]);
    
    res.json(reviews);
  } catch (error) {
    console.error('Ошибка получения отзывов:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Создание отзыва (только для авторизованных пользователей)
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { service_id, rating, comment } = req.body;
    
    // Валидация
    if (!service_id || !rating) {
      return res.status(400).json({ error: 'ID услуги и оценка обязательны' });
    }
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Оценка должна быть от 1 до 5' });
    }
    
    // Проверка существования услуги
    const service = await dbGet('SELECT id FROM services WHERE id = $1', [service_id]);
    if (!service) {
      return res.status(404).json({ error: 'Услуга не найдена' });
    }
    
    // Проверка существования отзыва от этого пользователя
    const existingReview = await dbGet('SELECT id FROM reviews WHERE user_id = $1 AND service_id = $2', 
      [userId, service_id]);
    
    if (existingReview) {
      return res.status(400).json({ error: 'Вы уже оставили отзыв на эту услугу' });
    }
    
    // Создание отзыва
    const result = await dbRun(
      'INSERT INTO reviews (user_id, service_id, rating, comment) VALUES ($1, $2, $3, $4)',
      [userId, service_id, rating, comment || null]
    );
    
    // Получение созданного отзыва
    const review = await dbGet(`
      SELECT 
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        u.full_name as user_name
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = $1
    `, [result.lastID]);
    
    res.status(201).json(review);
  } catch (error) {
    console.error('Ошибка создания отзыва:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Удаление отзыва (только для администратора или автора отзыва)
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const { id } = req.params;
    
    const review = await dbGet('SELECT user_id FROM reviews WHERE id = $1', [id]);
    if (!review) {
      return res.status(404).json({ error: 'Отзыв не найден' });
    }
    
    // Проверка прав доступа
    if (!isAdmin && review.user_id !== userId) {
      return res.status(403).json({ error: 'Нет прав на удаление этого отзыва' });
    }
    
    await dbRun('DELETE FROM reviews WHERE id = $1', [id]);
    
    res.json({ message: 'Отзыв удален' });
  } catch (error) {
    console.error('Ошибка удаления отзыва:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

