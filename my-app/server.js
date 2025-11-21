import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './backend/database.js';
import authRoutes from './backend/routes/auth.js';
import servicesRoutes from './backend/routes/services.js';
import cartRoutes from './backend/routes/cart.js';
import ordersRoutes from './backend/routes/orders.js';
import reviewsRoutes from './backend/routes/reviews.js';
import usersRoutes from './backend/routes/users.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Инициализация базы данных
initDatabase().then(() => {
  console.log('База данных инициализирована');
}).catch(err => {
  console.error('Ошибка инициализации БД:', err);
});

// Маршруты
app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/users', usersRoutes);

app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});





