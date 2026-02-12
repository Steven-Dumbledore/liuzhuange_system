const db = require('../config/db');

async function seed() {
  try {
    const [users] = await db.query('SELECT user_id FROM sys_user LIMIT 10');
    const uIds = users.map(u => u.user_id);
    if (uIds.length === 0) {
      console.error('未找到用户，请先注册用户');
      process.exit(1);
    }

    const books = [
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
      { name: '从黎明到衰落', cat: '人文/社科', author: '巴尔赞', isbn: '9787508611112' },
      { name: '影响力', cat: '经管', author: '西奥迪尼', isbn: '9787300124117' },
      { name: '原则', cat: '经管', author: '瑞·达利欧', isbn: '9787508682464' }
    ];

    const centerLng = 108.953;
    const centerLat = 34.228;

    console.log('🚀 开始生成 30 条真实的校园书籍信息...');

    for (let i = 0; i < 30; i++) {
      const uid = uIds[Math.floor(Math.random() * uIds.length)];
      const book = books[i % books.length];
      const suffix = Math.random().toString(36).slice(-3).toUpperCase();
      const bookName = `${book.name}_${suffix}`;
      
      // 使用 INSERT IGNORE 或先查询，这里改为简单的随机化 ISBN 后缀或直接不传重复 ISBN
      // 为了保持封面补全功能，我们允许 ISBN 稍微重复（如果数据库允许）或者为每本书生成唯一标识
      // 由于 book_base.isbn 是 UNIQUE 的，我们通过在 ISBN 后加随机数或只插入一次基础书来解决
      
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

      const lng = centerLng + (Math.random() - 0.5) * 0.01;
      const lat = centerLat + (Math.random() - 0.5) * 0.01;
      const price = (15 + Math.random() * 60).toFixed(2);

      await db.query(
        `INSERT INTO book_publish 
        (user_id, book_id, publish_type, book_condition, price, location, longitude, latitude, province, city, status, description) 
        VALUES (?, ?, 0, ?, ?, ?, ?, ?, '陕西省', '西安市', 0, ?)`,
        [uid, bid, 9, price, '西安理工大学雁塔校区', lng, lat, '真实书籍信息，坐标已对齐校区。']
      );
    }

    console.log('✨ 30 条真实书籍信息已成功录入。');
    process.exit(0);
  } catch (err) {
    console.error('生成失败:', err);
    process.exit(1);
  }
}

seed();
