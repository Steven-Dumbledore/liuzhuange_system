const db = require('../config/db');

async function seedFresh30() {
  try {
    const [users] = await db.query('SELECT user_id FROM sys_user LIMIT 10');
    const uIds = users.map(u => u.user_id);
    if (uIds.length === 0) {
      console.error('未找到用户，请先注册用户');
      process.exit(1);
    }

    const realBooks = [
      { name: '三体', cat: '科幻', author: '刘慈欣', isbn: '9787536692930' },
      { name: '活着', cat: '文学', author: '余华', isbn: '9787506365437' },
      { name: '解忧杂货店', cat: '文学', author: '东野圭吾', isbn: '9787544270878' },
      { name: '人类简史', cat: '人文/社科', author: '尤瓦尔·赫拉利', isbn: '9787508647357' },
      { name: '平凡的世界', cat: '文学', author: '路遥', isbn: '9787530215012' },
      { name: '围城', cat: '文学', author: '钱钟书', isbn: '9787020016129' },
      { name: '小王子', cat: '文学', author: '圣埃克苏佩里', isbn: '9787020042494' },
      { name: '算法导论', cat: '技术/算法', author: 'Cormen', isbn: '9787111407010' },
      { name: '心理学与生活', cat: '心理/社科', author: '格里格', isbn: '9787115111302' },
      { name: '白夜行', cat: '文学', author: '东野圭吾', isbn: '9787544258609' },
      { name: '追风筝的人', cat: '文学', author: '胡赛尼', isbn: '9787208061644' },
      { name: '百年孤独', cat: '文学', author: '马尔克斯', isbn: '9787544253994' },
      { name: '月亮与六便士', cat: '文学', author: '毛姆', isbn: '9787532773916' },
      { name: '影响力', cat: '经管', author: '西奥迪尼', isbn: '9787300124117' },
      { name: '原则', cat: '经管', author: '瑞·达利欧', isbn: '9787508682464' }
    ];

    const centerLng = 108.953;
    const centerLat = 34.228;

    console.log('🚀 开始为西安理工大学雁塔校区生成 30 条真实书籍信息...');

    for (let i = 0; i < 30; i++) {
      const uid = uIds[Math.floor(Math.random() * uIds.length)];
      const book = realBooks[i % realBooks.length];
      
      // 确保基础书库存在
      let bid;
      const [existing] = await db.query('SELECT book_id FROM book_base WHERE isbn = ?', [book.isbn]);
      if (existing.length > 0) {
        bid = existing[0].book_id;
      } else {
        const [r] = await db.query(
          'INSERT INTO book_base (book_name, book_category, author, isbn) VALUES (?, ?, ?, ?)',
          [book.name, book.cat, book.author, book.isbn]
        );
        bid = r.insertId;
      }

      // 坐标在校区中心 1km 范围内随机
      const lng = centerLng + (Math.random() - 0.5) * 0.01;
      const lat = centerLat + (Math.random() - 0.5) * 0.01;
      const price = (10 + Math.random() * 50).toFixed(2);

      await db.query(
        `INSERT INTO book_publish 
        (user_id, book_id, publish_type, book_condition, price, location, longitude, latitude, province, city, status, description) 
        VALUES (?, ?, 0, 9, ?, ?, ?, ?, '陕西省', '西安市', 0, ?)`,
        [uid, bid, price, '西安理工大学校区', lng, lat, '此书内容经典，欢迎校内同学自提。']
      );
    }

    console.log('✨ 30 条真实书籍信息已成功录入，地图显示已清爽。');
    process.exit(0);
  } catch (err) {
    console.error('生成失败:', err);
    process.exit(1);
  }
}

seedFresh30();
