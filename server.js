require('dotenv').config();
const app = require('./app');
const { ensureAdmin } = require('./controllers/adminController');

const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log(`流转阁后端服务已启动: http://localhost:${port}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`端口 ${port} 已被占用，正在尝试端口 ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('服务器启动失败:', err);
    }
  });
};

const INITIAL_PORT = process.env.PORT || 3000;
startServer(Number(INITIAL_PORT));

ensureAdmin().catch((err) => {
  console.warn('数据库未连接或管理员初始化跳过:', err.message || err);
});
