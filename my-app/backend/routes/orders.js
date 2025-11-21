import express from 'express';
import { dbAll, dbGet, dbRun } from '../database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * Получение всех заказов пользователя с информацией об услугах (JOIN запрос)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    let query = `
      SELECT 
        o.id,
        o.delivery_address,
        o.delivery_date,
        o.status,
        o.total_amount,
        o.created_at,
        u.full_name as user_name,
        u.email as user_email
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      WHERE ${isAdmin ? '1=1' : 'o.user_id = $1'}
      ORDER BY o.created_at DESC
    `;
    
    const params = isAdmin ? [] : [userId];
    const orders = await dbAll(query, params);
    
    // Получение элементов заказов для каждого заказа
    for (const order of orders) {
      const items = await dbAll(`
        SELECT 
          oi.id,
          oi.quantity,
          oi.price,
          s.name as service_name,
          s.description as service_description,
          cat.name as category_name
        FROM order_items oi
        LEFT JOIN services s ON oi.service_id = s.id
        LEFT JOIN categories cat ON s.category_id = cat.id
        WHERE oi.order_id = $1
      `, [order.id]);
      
      order.items = items;
    }
    
    res.json(orders);
  } catch (error) {
    console.error('Ошибка получения заказов:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Получение одного заказа
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    
    let query = `
      SELECT 
        o.id,
        o.delivery_address,
        o.delivery_date,
        o.status,
        o.total_amount,
        o.created_at,
        u.full_name as user_name,
        u.email as user_email
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      WHERE o.id = $1 ${isAdmin ? '' : 'AND o.user_id = $2'}
    `;
    
    const params = isAdmin ? [id] : [id, userId];
    const order = await dbGet(query, params);
    
    if (!order) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    
    // Получение элементов заказа
    const items = await dbAll(`
      SELECT 
        oi.id,
        oi.quantity,
        oi.price,
        s.name as service_name,
        s.description as service_description,
        cat.name as category_name
      FROM order_items oi
      LEFT JOIN services s ON oi.service_id = s.id
      LEFT JOIN categories cat ON s.category_id = cat.id
      WHERE oi.order_id = $1
    `, [id]);
    
    order.items = items;
    
    res.json(order);
  } catch (error) {
    console.error('Ошибка получения заказа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Создание заказа из корзины
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { delivery_address, delivery_date } = req.body;
    
    // Валидация
    if (!delivery_address || !delivery_date) {
      return res.status(400).json({ error: 'Адрес доставки и дата обязательны' });
    }
    
    // Проверка даты
    const deliveryDate = new Date(delivery_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (deliveryDate < today) {
      return res.status(400).json({ error: 'Дата доставки не может быть меньше текущей даты' });
    }
    
    // Получение корзины
    const cartItems = await dbAll(`
      SELECT 
        c.service_id,
        c.quantity,
        s.price
      FROM cart c
      LEFT JOIN services s ON c.service_id = s.id
      WHERE c.user_id = $1
    `, [userId]);
    
    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Корзина пуста' });
    }
    
    // Расчет общей суммы
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Создание заказа
    const orderResult = await dbRun(
      'INSERT INTO orders (user_id, delivery_address, delivery_date, total_amount) VALUES ($1, $2, $3, $4)',
      [userId, delivery_address, delivery_date, totalAmount]
    );
    
    const orderId = orderResult.lastID;
    
    // Добавление элементов заказа
    for (const item of cartItems) {
      await dbRun(
        'INSERT INTO order_items (order_id, service_id, quantity, price) VALUES ($1, $2, $3, $4)',
        [orderId, item.service_id, item.quantity, item.price]
      );
    }
    
    // Очистка корзины
    await dbRun('DELETE FROM cart WHERE user_id = $1', [userId]);
    
    // Получение созданного заказа
    const order = await dbGet(`
      SELECT 
        o.id,
        o.delivery_address,
        o.delivery_date,
        o.status,
        o.total_amount,
        o.created_at
      FROM orders o
      WHERE o.id = $1
    `, [orderId]);
    
    const items = await dbAll(`
      SELECT 
        oi.id,
        oi.quantity,
        oi.price,
        s.name as service_name,
        s.description as service_description,
        cat.name as category_name
      FROM order_items oi
      LEFT JOIN services s ON oi.service_id = s.id
      LEFT JOIN categories cat ON s.category_id = cat.id
      WHERE oi.order_id = $1
    `, [orderId]);
    
    order.items = items;
    
    res.status(201).json(order);
  } catch (error) {
    console.error('Ошибка создания заказа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Обновление статуса заказа (только для администратора)
 */
router.put('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Некорректный статус' });
    }
    
    const order = await dbGet('SELECT id FROM orders WHERE id = $1', [id]);
    if (!order) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    
    await dbRun('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    
    res.json({ message: 'Статус заказа обновлен' });
  } catch (error) {
    console.error('Ошибка обновления статуса:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

