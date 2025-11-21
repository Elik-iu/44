import pkg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

// Создание пула подключений к PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'taxi_service',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Промис-обертки для работы с БД
export async function dbRun(sql, params = []) {
  const client = await pool.connect();
  try {
    // Если запрос содержит RETURNING, используем его для получения ID
    if (sql.toUpperCase().includes('RETURNING')) {
      const result = await client.query(sql, params);
      return { 
        lastID: result.rows[0]?.id || null, 
        changes: result.rowCount || 0 
      };
    } else {
      // Для INSERT без RETURNING добавляем RETURNING id
      if (sql.toUpperCase().trim().startsWith('INSERT')) {
        const modifiedSql = sql + ' RETURNING id';
        const result = await client.query(modifiedSql, params);
        return { 
          lastID: result.rows[0]?.id || null, 
          changes: result.rowCount || 0 
        };
      } else {
        const result = await client.query(sql, params);
        return { 
          lastID: null, 
          changes: result.rowCount || 0 
        };
      }
    }
  } finally {
    client.release();
  }
}

export async function dbGet(sql, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows[0] || null;
  } finally {
    client.release();
  }
}

export async function dbAll(sql, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows || [];
  } finally {
    client.release();
  }
}

/**
 * Инициализация базы данных
 * Таблицы должны быть созданы через SQL скрипт: backend/migrations/create_database.sql
 * Если AUTO_CREATE_TABLES=true, таблицы создадутся автоматически (для разработки)
 */
export async function initDatabase() {
  try {
    // Проверка подключения к базе данных
    await pool.query('SELECT NOW()');
    console.log('✓ Подключение к PostgreSQL установлено');

    // Проверка существования таблиц
    const tablesCheck = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'users'
    `);
    
    const autoCreate = process.env.AUTO_CREATE_TABLES === 'true';
    
    if (tablesCheck.rows.length === 0) {
      if (!autoCreate) {
        console.error('❌ ОШИБКА: Таблицы не найдены в базе данных!');
        console.error('Выполните SQL скрипт: backend/migrations/create_database.sql');
        console.error('Или установите AUTO_CREATE_TABLES=true в .env для автоматического создания');
        throw new Error('Таблицы не найдены. Выполните миграции или включите AUTO_CREATE_TABLES');
      }
      console.log('Таблицы не найдены. Создание таблиц...');
    } else {
      console.log('✓ Таблицы найдены в базе данных');
      if (!autoCreate) {
        // Таблицы уже существуют, создаем только администратора и тестовые данные если нужно
        await createAdminIfNotExists();
        return;
      }
    }
    
    if (autoCreate && tablesCheck.rows.length === 0) {
      console.log('Автоматическое создание таблиц включено...');
      console.log('Создание таблиц в PostgreSQL...');

      // Таблица пользователей
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          full_name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          phone VARCHAR(50),
          default_address TEXT,
          role VARCHAR(50) DEFAULT 'user',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Таблица users создана/проверена');

      // Таблица категорий услуг
      await pool.query(`
        CREATE TABLE IF NOT EXISTS categories (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT
        )
      `);
      console.log('✓ Таблица categories создана/проверена');

      // Таблица услуг
      await pool.query(`
        CREATE TABLE IF NOT EXISTS services (
          id SERIAL PRIMARY KEY,
          category_id INTEGER,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          duration INTEGER,
          price DECIMAL(10, 2) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        )
      `);
      console.log('✓ Таблица services создана/проверена');

      // Таблица корзины
      await pool.query(`
        CREATE TABLE IF NOT EXISTS cart (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL,
          service_id INTEGER NOT NULL,
          quantity INTEGER DEFAULT 1,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
          UNIQUE(user_id, service_id)
        )
      `);
      console.log('✓ Таблица cart создана/проверена');

      // Таблица заказов
      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL,
          delivery_address TEXT NOT NULL,
          delivery_date DATE NOT NULL,
          status VARCHAR(50) DEFAULT 'pending',
          total_amount DECIMAL(10, 2) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ Таблица orders создана/проверена');

      // Таблица элементов заказа
      await pool.query(`
        CREATE TABLE IF NOT EXISTS order_items (
          id SERIAL PRIMARY KEY,
          order_id INTEGER NOT NULL,
          service_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          price DECIMAL(10, 2) NOT NULL,
          FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ Таблица order_items создана/проверена');

      // Таблица отзывов
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reviews (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL,
          service_id INTEGER NOT NULL,
          rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
          comment TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ Таблица reviews создана/проверена');

      // Создание индексов для улучшения производительности
      await pool.query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_services_category ON services(category_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_cart_user ON cart(user_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_reviews_service ON reviews(service_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id)');
      console.log('✓ Индексы созданы/проверены');

      // Добавление тестовых данных
      await seedDatabase();
    }

    // Создание администратора по умолчанию
    await createAdminIfNotExists();
    
    console.log('✓ База данных PostgreSQL инициализирована успешно');
  } catch (error) {
    console.error('Ошибка инициализации БД:', error);
    throw error;
  }
}

/**
 * Создание администратора по умолчанию
 */
async function createAdminIfNotExists() {
  try {
    const adminExists = await dbGet('SELECT id FROM users WHERE email = $1', ['admin@taxi.com']);
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await pool.query(
        'INSERT INTO users (full_name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id',
        ['Администратор', 'admin@taxi.com', hashedPassword, 'admin']
      );
      console.log('✓ Создан администратор: admin@taxi.com / admin123');
    }
  } catch (error) {
    console.error('Ошибка создания администратора:', error);
  }
}

/**
 * Заполнение базы данных тестовыми данными
 */
async function seedDatabase() {
  try {
    // Проверка наличия данных
    const categoriesCount = await dbGet('SELECT COUNT(*) as count FROM categories');
    if (categoriesCount && parseInt(categoriesCount.count) > 0) return;

    // Категории
    await pool.query('INSERT INTO categories (name, description) VALUES ($1, $2)', 
      ['Эконом', 'Эконом класс такси']);
    await pool.query('INSERT INTO categories (name, description) VALUES ($1, $2)', 
      ['Комфорт', 'Комфорт класс такси']);
    await pool.query('INSERT INTO categories (name, description) VALUES ($1, $2)', 
      ['Бизнес', 'Бизнес класс такси']);

    const categories = await dbAll('SELECT id FROM categories ORDER BY id');

    // Услуги
    const services = [
      { category_id: categories[0].id, name: 'Поездка по городу', description: 'Поездка в пределах города', duration: 30, price: 500 },
      { category_id: categories[0].id, name: 'Поездка в аэропорт', description: 'Трансфер в аэропорт', duration: 60, price: 1500 },
      { category_id: categories[1].id, name: 'Комфорт по городу', description: 'Поездка на комфортном автомобиле', duration: 30, price: 800 },
      { category_id: categories[1].id, name: 'Комфорт в аэропорт', description: 'Трансфер в аэропорт на комфортном автомобиле', duration: 60, price: 2000 },
      { category_id: categories[2].id, name: 'Бизнес по городу', description: 'Поездка на премиум автомобиле', duration: 30, price: 1200 },
      { category_id: categories[2].id, name: 'Бизнес в аэропорт', description: 'Трансфер в аэропорт на премиум автомобиле', duration: 60, price: 3000 },
    ];

    for (const service of services) {
      await pool.query(
        'INSERT INTO services (category_id, name, description, duration, price) VALUES ($1, $2, $3, $4, $5)',
        [service.category_id, service.name, service.description, service.duration, service.price]
      );
    }

    console.log('Тестовые данные добавлены');
  } catch (error) {
    console.error('Ошибка заполнения тестовыми данными:', error);
  }
}

// Экспорт пула для использования в других модулях
export { pool };
