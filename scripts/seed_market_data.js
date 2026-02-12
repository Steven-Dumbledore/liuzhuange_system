const db = require('../config/db');
const { findOrCreateBook } = require('../controllers/bookController');

const SEED_BOOKS = [
  { name: '百年孤独', author: '马尔克斯', isbn: '9787544253994', category: '经典/文学' },
  { name: '三体', author: '刘慈欣', isbn: '9787536692930', category: '科幻/文学' },
  { name: '人类简史', author: '赫拉利', isbn: '9787508647357', category: '人文/社科' },
  { name: '代码大全', author: '麦克康奈尔', isbn: '9787121022982', category: '技术/计算机' },
  { name: '解忧杂货店', author: '东野圭吾', isbn: '9787544270878', category: '治愈/文学' },
  { name: '非暴力沟通', author: '马歇尔', isbn: '9787508048352', category: '心理/人文' },
  { name: '算法导论', author: 'Cormen', isbn: '9787111407010', category: '技术/算法' },
  { name: '心理学与生活', author: '格里格', isbn: '9787115111302', category: '心理/社科' },
  { name: '自私的基因', author: '道金斯', isbn: '9787508629902', category: '科普/生物' },
  { name: '富爸爸穷爸爸', author: '清崎', isbn: '9787213019142', category: '经管/理财' }
];

const LOCATIONS = ['大雁塔', '小寨', '西安交通大学', '西北工业大学', '曲江新区', '高新咖啡街区', '钟楼', '陕西历史博物馆'];

async function run() {
  try {
    // 获取普通用户
    const [users] = await db.query('SELECT user_id FROM sys_user WHERE user_type = 0 LIMIT 30');
    if (users.length === 0) {
      console.error('❌ 错误：数据库中没有可用的普通用户，请先注册用户。');
      process.exit(1);
    }

    console.log('🚀 开始向数据库录入 500 条真实书籍数据...');
    
    for (let i = 0; i < 500; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const seed = SEED_BOOKS[Math.floor(Math.random() * SEED_BOOKS.length)];
      const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
      
      // 1. 基础书库入库
      const bookId = await findOrCreateBook({
        isbn: seed.isbn,
        book_name: seed.name,
        author: seed.author,
        book_category: seed.category
      });

      // 2. 随机价格和品相
      const price = (Math.random() * 80 + 10).toFixed(2);
      const condition = Math.floor(Math.random() * 3) + 7; // 7-9成新

      // 3. 发布到市场 (publish_type: 0-出售)
      const lng = (108.9 + Math.random() * 0.1).toFixed(6);
      const lat = (34.2 + Math.random() * 0.1).toFixed(6);
      const [r] = await db.query(
        'INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, location, longitude, latitude, status) VALUES (?, ?, 0, ?, ?, ?, ?, ?, 0)',
        [user.user_id, bookId, condition, price, loc, lng, lat]
      );

      // 4. 同步到个人书架 (shelf_type: 3-未出售)
      await db.query(
        'INSERT INTO user_bookshelf (user_id, publish_id, shelf_type, tag_color, tag_text) VALUES (?, ?, 3, "#FF9800", "未出售")',
        [user.user_id, r.insertId]
      );

      if ((i + 1) % 50 === 0) {
        console.log(`已完成 ${i + 1}/500 条...`);
      }
    }

    console.log('✨ 恭喜！500 条书籍数据已成功录入数据库。');
    console.log('现在您可以刷新“书籍市场”查看效果。');
    process.exit(0);
  } catch (err) {
    console.error('❌ 录入过程中发生错误:', err.message);
    process.exit(1);
  }
}

run();
