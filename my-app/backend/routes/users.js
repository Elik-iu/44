import express from 'express';
import bcrypt from 'bcryptjs';
import { dbGet, dbRun } from '../database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * Получение информации о текущем пользователе
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await dbGet(
      'SELECT id, full_name, email, phone, default_address, role FROM users WHERE id = ?',
      [userId]
    );
    
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Обновление информации о пользователе
 */
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { full_name, email, phone, default_address } = req.body;
    
    // Проверка email на уникальность (если изменяется)
    if (email) {
      const existingUser = await dbGet('SELECT id FROM users WHERE email = $1 AND id != $2', 
        [email, userId]);
      if (existingUser) {
        return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
      }
      
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Некорректный email' });
      }
    }
    
    // Обновление данных
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (full_name !== undefined) {
      updates.push(`full_name = $${paramIndex}`);
      params.push(full_name);
      paramIndex++;
    }
    if (email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      params.push(email);
      paramIndex++;
    }
    if (phone !== undefined) {
      updates.push(`phone = $${paramIndex}`);
      params.push(phone);
      paramIndex++;
    }
    if (default_address !== undefined) {
      updates.push(`default_address = $${paramIndex}`);
      params.push(default_address);
      paramIndex++;
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'Нет данных для обновления' });
    }
    
    params.push(userId);
    await dbRun(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
      params
    );
    
    // Получение обновленного пользователя
    const user = await dbGet(
      'SELECT id, full_name, email, phone, default_address, role FROM users WHERE id = $1',
      [userId]
    );
    
    res.json(user);
  } catch (error) {
    console.error('Ошибка обновления пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Изменение пароля
 */
router.put('/me/password', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { old_password, new_password } = req.body;
    
    if (!old_password || !new_password) {
      return res.status(400).json({ error: 'Старый и новый пароль обязательны' });
    }
    
    if (new_password.length < 6) {
      return res.status(400).json({ error: 'Новый пароль должен быть не менее 6 символов' });
    }
    
    // Получение текущего пароля
    const user = await dbGet('SELECT password FROM users WHERE id = $1', [userId]);
    
    // Проверка старого пароля
    const isValidPassword = await bcrypt.compare(old_password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Неверный старый пароль' });
    }
    
    // Хеширование нового пароля
    const hashedPassword = await bcrypt.hash(new_password, 10);
    
    // Обновление пароля
    await dbRun('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, userId]);
    
    res.json({ message: 'Пароль успешно изменен' });
  } catch (error) {
    console.error('Ошибка изменения пароля:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Получение всех пользователей (только для администратора)
 */
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await dbAll(
      'SELECT id, full_name, email, phone, default_address, role, created_at FROM users ORDER BY created_at DESC'
    );
    
    res.json(users);
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

/**
 * Удаление пользователя (только для администратора)
 */
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (id == req.user.id) {
      return res.status(400).json({ error: 'Нельзя удалить самого себя' });
    }
    
    const user = await dbGet('SELECT id FROM users WHERE id = $1', [id]);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    await dbRun('DELETE FROM users WHERE id = $1', [id]);
    
    res.json({ message: 'Пользователь удален' });
  } catch (error) {
    console.error('Ошибка удаления пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

