const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const publishRoutes = require('./routes/publishRoutes');
const bookshelfRoutes = require('./routes/bookshelfRoutes');
const orderRoutes = require('./routes/orderRoutes');
const messageRoutes = require('./routes/messageRoutes');
const carbonRoutes = require('./routes/carbonRoutes');
const trackRoutes = require('./routes/trackRoutes');
const recommendRoutes = require('./routes/recommendRoutes');
const adminRoutes = require('./routes/adminRoutes');
const statsRoutes = require('./routes/statsRoutes');
const portraitRoutes = require('./routes/portraitRoutes');
const commonRoutes = require('./routes/commonRoutes');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件托管
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/publish', publishRoutes);
app.use('/api/bookshelf', bookshelfRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/message', messageRoutes);
app.use('/api/carbon', carbonRoutes);
app.use('/api/track', trackRoutes);
app.use('/api/recommend', recommendRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/portrait', portraitRoutes);
app.use('/api/common', commonRoutes);

app.get('/health', (req, res) => {
  res.json({ ok: true, message: '流转阁后端服务运行中' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ code: 500, message: err.message || '服务器错误', data: null });
});

module.exports = app;
