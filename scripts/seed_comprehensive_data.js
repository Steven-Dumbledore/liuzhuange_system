const mysql = require('mysql2/promise');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const sha1 = (str) => crypto.createHash('sha1').update(String(str).trim()).digest('hex');

// 西安市雁塔区地理范围
const YANTA_BOUNDS = {
  minLat: 34.16, maxLat: 34.25,
  minLng: 108.85, maxLng: 109.02
};

const YANTA_LOCATIONS = ['小寨十字', '大雁塔北广场', '曲江大悦城', '高新咖啡街区', '吉祥村地铁站', '陕西历史博物馆旁', '交大一附院附近', '西安城市运动公园', '电子城街道', '鱼化寨附近'];

// 真实图书种子数据
const BOOKS_SEED = [
  { name: '三体：全三册', author: '刘慈欣', category: '文学/科幻', isbn: '9787536692930', publisher: '重庆出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787536692930-L.jpg' },
  { name: '活着', author: '余华', category: '文学/经典', isbn: '9787506365437', publisher: '作家出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787506365437-L.jpg' },
  { name: '深入理解计算机系统', author: 'Randal E.Bryant', category: '计算机/技术', isbn: '9787111544937', publisher: '机械工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787111544937-L.jpg' },
  { name: '解忧杂货店', author: '东野吾', category: '文学/悬疑', isbn: '9787544270878', publisher: '南海出版公司', cover: 'https://covers.openlibrary.org/b/isbn/9787544270878-L.jpg' },
  { name: '算法导论', author: 'Thomas H.Cormen', category: '计算机/算法', isbn: '9787111407010', publisher: '机械工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787111407010-L.jpg' },
  { name: '代码大全', author: 'Steve McConnell', category: '计算机/软件工程', isbn: '9787121022982', publisher: '电子工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787121022982-L.jpg' },
  { name: '围城', author: '钱钟书', category: '文学/经典', isbn: '9787020011643', publisher: '人民文学出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787020011643-L.jpg' },
  { name: '非暴力沟通', author: '马歇尔·卢森堡', category: '人文/心理', isbn: '9787508048352', publisher: '华夏出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787508048352-L.jpg' },
  { name: '被讨厌的勇气', author: '岸见一郎', category: '人文/心理', isbn: '9787111495482', publisher: '机械工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787111495482-L.jpg' },
  { name: '影响力', author: '罗伯特·西奥迪尼', category: '经管/社会', isbn: '9787300075548', publisher: '中国人民大学出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787300075548-L.jpg' },
  { name: '白夜行', author: '东野吾', category: '文学/悬疑', isbn: '9787544242516', publisher: '南海出版公司', cover: 'https://covers.openlibrary.org/b/isbn/9787544242516-L.jpg' },
  { name: '小王子', author: '圣埃克苏佩里', category: '少儿/绘本', isbn: '9787532754687', publisher: '上海译文出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787532754687-L.jpg' },
  { name: '富爸爸穷爸爸', author: '罗伯特·清崎', category: '经管/理财', isbn: '9787213019142', publisher: '四川文艺出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787213019142-L.jpg' },
  { name: '艺术的故事', author: '贡布里希', category: '艺术/设计', isbn: '9787532744312', publisher: '广西美术出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787532744312-L.jpg' },
  { name: '平凡的世界', author: '路遥', category: '文学/经典', isbn: '9787530211380', publisher: '北京十月文艺出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787530211380-L.jpg' }
];

const NICKNAMES = ['雁塔书生', '曲江悦读', '小寨书虫', '高新读报人', '墨香长安', '晨曦书屋', '纸墨流转', '悦读空间', '拾荒者', '书林漫步', '阅尽繁华', '书情画意', '文海拾贝', '学海无涯', '开卷有益', '书山有路', '勤学好问', '韦编三绝', '悬梁刺股', '博览群书', '万卷书屋', '智慧之源', '求知若渴', '温故知新', '书香门第', '墨笔生花', '书画人生', '长安学子', '读行天下', '书海泛舟'];

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
    connectionLimit: 10
  });

  console.log('--- 开始全量数据注入任务 ---');

  try {
    // 1. 创建 30 个特定格式账户
    const userIds = [];
    const baseUsername = 3220561003;
    for (let i = 0; i < 30; i++) {
      const username = String(baseUsername + i);
      const nickname = NICKNAMES[i];
      const [r] = await pool.query(
        'INSERT INTO sys_user (username, password, nickname, user_type, status) VALUES (?, ?, ?, 0, 0) ON DUPLICATE KEY UPDATE user_id=user_id',
        [username, sha1('123456'), nickname]
      );
      if (r.insertId) userIds.push(r.insertId);
      else {
        const [existing] = await pool.query('SELECT user_id FROM sys_user WHERE username = ?', [username]);
        userIds.push(existing[0].user_id);
      }
    }
    console.log(`[√] 成功准备 30 个特定账户 (账号范围: ${baseUsername}-${baseUsername+29})`);

    // 2. 初始化书籍基础库
    const bookBaseIds = [];
    for (const b of BOOKS_SEED) {
      const [r] = await pool.query(
        'INSERT INTO book_base (book_name, author, book_category, isbn, publisher) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE book_id=book_id',
        [b.name, b.author, b.category, b.isbn, b.publisher]
      );
      if (r.insertId) bookBaseIds.push(r.insertId);
      else {
        const [ex] = await pool.query('SELECT book_id FROM book_base WHERE isbn = ?', [b.isbn]);
        bookBaseIds.push(ex[0].book_id);
      }
    }
    console.log(`[√] 基础书库初始化完成: ${bookBaseIds.length} 本真实书籍`);

    // 3. 发布数据生成 (满足 3 售 2 求，总计补充至 500 条)
    let totalPublished = 0;
    const allInsertedPubIds = [];

    // a. 满足每人 3 售 2 求
    for (const uid of userIds) {
      for (let j = 0; j < 5; j++) {
        const isSell = j < 3;
        const bookIdx = Math.floor(Math.random() * BOOKS_SEED.length);
        const bookId = bookBaseIds[bookIdx];
        const bookMeta = BOOKS_SEED[bookIdx];
        
        const [r] = await pool.query(
          `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            uid, bookId, isSell ? 0 : 1, 
            isSell ? (Math.floor(Math.random() * 3) + 7) : 9, // 出售书籍成色 7-9，求购 9
            (Math.random() * 100 + 5).toFixed(2),
            bookMeta.cover,
            YANTA_LOCATIONS[Math.floor(Math.random() * YANTA_LOCATIONS.length)],
            (YANTA_BOUNDS.minLng + Math.random() * (YANTA_BOUNDS.maxLng - YANTA_BOUNDS.minLng)).toFixed(6),
            (YANTA_BOUNDS.minLat + Math.random() * (YANTA_BOUNDS.maxLat - YANTA_BOUNDS.minLat)).toFixed(6)
          ]
        );
        allInsertedPubIds.push(r.insertId);
        totalPublished++;
      }
    }
    console.log(`[√] 已完成 30 位用户的 150 条基础发布 (3 售 2 求)`);

    // b. 补充至 500 条
    const remaining = 500 - totalPublished;
    for (let k = 0; k < remaining; k++) {
      const uid = userIds[Math.floor(Math.random() * userIds.length)];
      const bookIdx = Math.floor(Math.random() * BOOKS_SEED.length);
      const bookId = bookBaseIds[bookIdx];
      const bookMeta = BOOKS_SEED[bookIdx];
      
      const [r] = await pool.query(
        `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          uid, bookId, Math.random() > 0.3 ? 0 : 1, 
          Math.floor(Math.random() * 4) + 6, 
          (Math.random() * 150 + 10).toFixed(2),
          bookMeta.cover,
          YANTA_LOCATIONS[Math.floor(Math.random() * YANTA_LOCATIONS.length)],
          (YANTA_BOUNDS.minLng + Math.random() * (YANTA_BOUNDS.maxLng - YANTA_BOUNDS.minLng)).toFixed(6),
          (YANTA_BOUNDS.minLat + Math.random() * (YANTA_BOUNDS.maxLat - YANTA_BOUNDS.minLat)).toFixed(6)
        ]
      );
      allInsertedPubIds.push(r.insertId);
    }
    console.log(`[√] 市场发布数据已补全至总计 500 条`);

    // 4. 书架数据录入 (每人 6 本不同分类)
    for (const uid of userIds) {
      // 随机打乱发布 ID 列表以选择
      const shuffledPubs = [...allInsertedPubIds].sort(() => 0.5 - Math.random());
      const selectedPubs = shuffledPubs.slice(0, 6);
      
      for (let s = 0; s < 6; s++) {
        const pubId = selectedPubs[s];
        const shelfType = Math.floor(Math.random() * 4) + 1; // 1-4
        const tag = ['收藏', '我的求购', '未出售', '未收货'][shelfType - 1];
        const color = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0'][shelfType - 1];
        
        await pool.query(
          'INSERT IGNORE INTO user_bookshelf (user_id, publish_id, shelf_type, tag_text, tag_color) VALUES (?, ?, ?, ?, ?)',
          [uid, pubId, shelfType, tag, color]
        );
      }
    }
    console.log(`[√] 账户书架初始化完成 (30用户 x 6本多样化书籍)`);

    console.log('--- 数据注入任务全部圆满完成 ---');
  } catch (err) {
    console.error('注入失败:', err);
  } finally {
    await pool.end();
  }
}

run();
