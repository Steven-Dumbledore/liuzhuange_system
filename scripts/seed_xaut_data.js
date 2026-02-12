const db = require('../config/db');

async function seed() {
  try {
    const [users] = await db.query('SELECT user_id FROM sys_user LIMIT 10');
    const uIds = users.map(u => u.user_id);
    if (uIds.length === 0) {
      console.error('未找到用户，请先注册用户');
      process.exit(1);
    }

    const categories = ['文学', '科技', '教育', '经管', '生活', '艺术', '技术/算法', '人文/社科'];
    const centerLng = 108.953;
    const centerLat = 34.228;

    console.log('🚀 开始生成 100 条西安理工大学雁塔校区周边的书籍信息...');

    for (let i = 1; i <= 100; i++) {
      const uid = uIds[Math.floor(Math.random() * uIds.length)];
      const cat = categories[Math.floor(Math.random() * categories.length)];
      const bookName = `校区书籍_${Math.random().toString(36).slice(-4).toUpperCase()}`;
      
      // 1. 插入基础书库
      const [r] = await db.query(
        'INSERT INTO book_base (book_name, book_category, author, publisher) VALUES (?, ?, ?, ?)',
        [bookName, cat, '校园作者', '校内出版']
      );
      const bid = r.insertId;

      // 2. 模拟坐标 (在校区 1km 范围内随机)
      const lng = centerLng + (Math.random() - 0.5) * 0.015;
      const lat = centerLat + (Math.random() - 0.5) * 0.015;
      const price = (5 + Math.random() * 50).toFixed(2);

      // 3. 插入发布信息
      await db.query(
        `INSERT INTO book_publish 
        (user_id, book_id, publish_type, book_condition, price, location, longitude, latitude, province, city, status, description) 
        VALUES (?, ?, 0, ?, ?, ?, ?, ?, '陕西省', '西安市', 0, ?)`,
        [uid, bid, 8 + Math.floor(Math.random() * 3), price, '西安理工大学雁塔校区附近', lng, lat, '此书保存完好，欢迎同校同学自提。']
      );

      if (i % 20 === 0) console.log(`已完成 ${i}/100 条...`);
    }

    console.log('✨ 100 条书籍信息已成功录入，坐标已对齐西安理工大学雁塔校区。');
    process.exit(0);
  } catch (err) {
    console.error('生成失败:', err);
    process.exit(1);
  }
}

seed();
