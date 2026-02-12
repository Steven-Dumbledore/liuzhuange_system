const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function seed() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
    connectionLimit: 10
  });

  console.log('--- 开始生成 873 条已完成订单及流转轨迹 ---');

  try {
    const [users] = await pool.query('SELECT user_id FROM sys_user');
    if (users.length < 2) {
      console.error('用户数量不足，请先注册至少两个账号');
      return;
    }

    const [pubs] = await pool.query('SELECT publish_id, price, longitude, latitude, location FROM book_publish LIMIT 1000');
    if (pubs.length === 0) {
      console.error('书籍发布记录不足，请先发布书籍');
      return;
    }

    // 西安雁塔区中心坐标
    const YANTA_LAT = 34.21;
    const YANTA_LNG = 108.94;

    // 清理旧数据以防干扰统计 (可选)
    await pool.query('DELETE FROM transaction_track');
    await pool.query('DELETE FROM order_info');
    await pool.query('DELETE FROM carbon_stats');

    for (let i = 0; i < 873; i++) {
      const buyer = users[Math.floor(Math.random() * users.length)];
      const pub = pubs[Math.floor(Math.random() * pubs.length)];
      
      // 随机找个卖家（不能是买家自己）
      const sellerId = pub.user_id || users.find(u => u.user_id !== buyer.user_id).user_id;

      const price = pub.price || (Math.random() * 50 + 10).toFixed(2);
      
      // 起点：雁塔区随机坐标
      const sLat = YANTA_LAT + (Math.random() - 0.5) * 0.05;
      const sLng = YANTA_LNG + (Math.random() - 0.5) * 0.05;
      
      // 终点：全国主要城市范围
      const eLat = 20 + Math.random() * 25; // 20N - 45N
      const eLng = 80 + Math.random() * 40;  // 80E - 120E

      // 1. 创建订单 (status=3 已完成)
      const orderNo = `ORD${Date.now()}${i}`;
      const [orderRes] = await pool.query(
        `INSERT INTO order_info (order_no, buyer_id, seller_id, publish_id, order_amount, order_status, create_time, receive_time)
         VALUES (?, ?, ?, ?, ?, 3, NOW(), NOW())`,
        [orderNo, buyer.user_id, sellerId, pub.publish_id, price]
      );
      const orderId = orderRes.insertId;

      // 2. 创建轨迹 (3D 飞线数据)
      await pool.query(
        `INSERT INTO transaction_track (order_id, start_location, end_location, start_longitude, start_latitude, end_longitude, end_latitude, map_level)
         VALUES (?, '西安雁塔', '目的地', ?, ?, ?, ?, 1)`,
        [orderId, sLng, sLat, eLng, eLat]
      );

      // 3. 累计减碳数据
      // 每本书 5.5kg 碳排放，每 15 本书 1 棵树 (1/15 = 0.0667)
      await pool.query(
        `INSERT INTO carbon_stats (save_trees, reduce_carbon, save_money, total_books) VALUES (?, ?, ?, 1)`,
        [0.0667, 5.5, price]
      );

      if (i % 100 === 0) console.log(`已完成 ${i} 条...`);
    }

    console.log('--- 873 条数据注入成功 ---');
  } catch (err) {
    console.error('注入失败:', err);
  } finally {
    await pool.end();
  }
}

seed();
