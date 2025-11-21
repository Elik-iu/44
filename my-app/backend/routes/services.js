import express from 'express';
import { dbAll, dbGet, dbRun } from '../database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * Получение всех услуг с категориями (JOIN запрос)
 */
router.get('/', async (req, res) => {
  try {
    const { category_id, min_price, max_price } = req.query;
    
    let query = `
      SELECT 
        s.id,
        s.name,
        s.description,
        s.duration,
        s.price,
        c.id as category_id,
        c.name as category_name,
        c.description as category_description
      FROM services s
      LEFT JOIN categories c ON s.category_id = c.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (category_id) {
      query += ` AND s.category_id = $${paramIndex}`;
      params.push(category_id);
      paramIndex++;
    }
    
    if (min_price) {
      query += ` AND s.price >= $${paramIndex}`;
      params.push(min_price);
      paramIndex++;
    }
    
    if (max_price) {
      query += ` AND s.price <= $${paramIndex}`;
      params.push(max_price);
      paramIndex++;
    }
    
    query += ' ORDER BY s.name';
    
    const services = await dbAll(query, params);
    
    res.json(services);
  } catch (error) {
    console.error('Ошибка получения услуг:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Получение одной услуги с категорией и отзывами
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Получение услуги с категорией
    const service = await dbGet(`
      SELECT 
        s.id,
        s.name,
        s.description,
        s.duration,
        s.price,
        c.id as category_id,
        c.name as category_name,
        c.description as category_description
      FROM services s
      LEFT JOIN categories c ON s.category_id = c.id
      WHERE s.id = $1
    `, [id]);
    
    if (!service) {
      return res.status(404).json({ error: 'Услуга не найдена' });
    }
    
    // Получение отзывов с информацией о пользователях
    const reviews = await dbAll(`
      SELECT 
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        u.full_name as user_name
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.service_id = $1
      ORDER BY r.created_at DESC
    `, [id]);
    
    res.json({ ...service, reviews });
  } catch (error) {
    console.error('Ошибка получения услуги:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Создание новой услуги (только для администратора)
 */
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { category_id, name, description, duration, price } = req.body;
    
    if (!name || !price) {
      return res.status(400).json({ error: 'Название и цена обязательны' });
    }
    
    const result = await dbRun(
      'INSERT INTO services (category_id, name, description, duration, price) VALUES ($1, $2, $3, $4, $5)',
      [category_id || null, name, description || null, duration || null, price]
    );
    
    const service = await dbGet(`
      SELECT 
        s.id,
        s.name,
        s.description,
        s.duration,
        s.price,
        c.id as category_id,
        c.name as category_name
      FROM services s
      LEFT JOIN categories c ON s.category_id = c.id
      WHERE s.id = $1
    `, [result.lastID]);
    
    res.status(201).json(service);
  } catch (error) {
    console.error('Ошибка создания услуги:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Обновление услуги (только для администратора)
 */
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, duration, price } = req.body;
    
    const service = await dbGet('SELECT id FROM services WHERE id = $1', [id]);
    if (!service) {
      return res.status(404).json({ error: 'Услуга не найдена' });
    }
    
    await dbRun(
      'UPDATE services SET category_id = $1, name = $2, description = $3, duration = $4, price = $5 WHERE id = $6',
      [category_id || null, name, description || null, duration || null, price, id]
    );
    
    const updatedService = await dbGet(`
      SELECT 
        s.id,
        s.name,
        s.description,
        s.duration,
        s.price,
        c.id as category_id,
        c.name as category_name
      FROM services s
      LEFT JOIN categories c ON s.category_id = c.id
      WHERE s.id = $1
    `, [id]);
    
    res.json(updatedService);
  } catch (error) {
    console.error('Ошибка обновления услуги:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Удаление услуги (только для администратора)
 */
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const service = await dbGet('SELECT id FROM services WHERE id = $1', [id]);
    if (!service) {
      return res.status(404).json({ error: 'Услуга не найдена' });
    }
    
    await dbRun('DELETE FROM services WHERE id = $1', [id]);
    
    res.json({ message: 'Услуга удалена' });
  } catch (error) {
    console.error('Ошибка удаления услуги:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Получение всех категорий
 */
router.get('/categories/all', async (req, res) => {
  try {
    const categories = await dbAll('SELECT * FROM categories ORDER BY name');
    res.json(categories);
  } catch (error) {
    console.error('Ошибка получения категорий:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Создание категории (только для администратора)
 */
router.post('/categories', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Название категории обязательно' });
    }
    
    const result = await dbRun(
      'INSERT INTO categories (name, description) VALUES ($1, $2)',
      [name, description || null]
    );
    
    const category = await dbGet('SELECT * FROM categories WHERE id = $1', [result.lastID]);
    
    res.status(201).json(category);
  } catch (error) {
    console.error('Ошибка создания категории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Обновление категории (только для администратора)
 */
router.put('/categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    
    const category = await dbGet('SELECT id FROM categories WHERE id = $1', [id]);
    if (!category) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }
    
    await dbRun(
      'UPDATE categories SET name = $1, description = $2 WHERE id = $3',
      [name, description || null, id]
    );
    
    const updatedCategory = await dbGet('SELECT * FROM categories WHERE id = $1', [id]);
    
    res.json(updatedCategory);
  } catch (error) {
    console.error('Ошибка обновления категории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Удаление категории (только для администратора)
 */
router.delete('/categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const category = await dbGet('SELECT id FROM categories WHERE id = $1', [id]);
    if (!category) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }
    
    await dbRun('DELETE FROM categories WHERE id = $1', [id]);
    
    res.json({ message: 'Категория удалена' });
  } catch (error) {
    console.error('Ошибка удаления категории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

