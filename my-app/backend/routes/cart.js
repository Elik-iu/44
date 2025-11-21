import express from 'express';
import { dbAll, dbGet, dbRun } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * Получение корзины пользователя с информацией об услугах (JOIN запрос)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const cartItems = await dbAll(`
      SELECT 
        c.id,
        c.quantity,
        s.id as service_id,
        s.name as service_name,
        s.description as service_description,
        s.duration as service_duration,
        s.price as service_price,
        cat.name as category_name
      FROM cart c
      LEFT JOIN services s ON c.service_id = s.id
      LEFT JOIN categories cat ON s.category_id = cat.id
      WHERE c.user_id = $1
      ORDER BY c.id DESC
    `, [userId]);
    
    // Расчет общей суммы
    const total = cartItems.reduce((sum, item) => sum + (item.service_price * item.quantity), 0);
    
    res.json({ items: cartItems, total });
  } catch (error) {
    console.error('Ошибка получения корзины:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Добавление услуги в корзину
 */
router.post('/add', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { service_id, quantity = 1 } = req.body;
    
    if (!service_id) {
      return res.status(400).json({ error: 'ID услуги обязателен' });
    }
    
    // Проверка существования услуги
    const service = await dbGet('SELECT id FROM services WHERE id = $1', [service_id]);
    if (!service) {
      return res.status(404).json({ error: 'Услуга не найдена' });
    }
    
    // Проверка наличия в корзине
    const existingItem = await dbGet('SELECT id, quantity FROM cart WHERE user_id = $1 AND service_id = $2', 
      [userId, service_id]);
    
    if (existingItem) {
      // Обновление количества
      await dbRun(
        'UPDATE cart SET quantity = quantity + $1 WHERE id = $2',
        [quantity, existingItem.id]
      );
    } else {
      // Добавление нового элемента
      await dbRun(
        'INSERT INTO cart (user_id, service_id, quantity) VALUES ($1, $2, $3)',
        [userId, service_id, quantity]
      );
    }
    
    res.json({ message: 'Услуга добавлена в корзину' });
  } catch (error) {
    console.error('Ошибка добавления в корзину:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Обновление количества товара в корзине
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantity } = req.body;
    
    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Количество должно быть больше 0' });
    }
    
    // Проверка принадлежности корзины пользователю
    const cartItem = await dbGet('SELECT id FROM cart WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!cartItem) {
      return res.status(404).json({ error: 'Элемент корзины не найден' });
    }
    
    await dbRun('UPDATE cart SET quantity = $1 WHERE id = $2', [quantity, id]);
    
    res.json({ message: 'Количество обновлено' });
  } catch (error) {
    console.error('Ошибка обновления корзины:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Удаление услуги из корзины
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    // Проверка принадлежности корзины пользователю
    const cartItem = await dbGet('SELECT id FROM cart WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!cartItem) {
      return res.status(404).json({ error: 'Элемент корзины не найден' });
    }
    
    await dbRun('DELETE FROM cart WHERE id = $1', [id]);
    
    res.json({ message: 'Услуга удалена из корзины' });
  } catch (error) {
    console.error('Ошибка удаления из корзины:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Очистка корзины
 */
router.delete('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    await dbRun('DELETE FROM cart WHERE user_id = $1', [userId]);
    
    res.json({ message: 'Корзина очищена' });
  } catch (error) {
    console.error('Ошибка очистки корзины:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

