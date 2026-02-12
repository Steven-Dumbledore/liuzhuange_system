const mysql = require('mysql2/promise');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const sha1 = (str) => crypto.createHash('sha1').update(String(str).trim()).digest('hex');

// 西安市雁塔区地理范围
const YANTA_BOUNDS = {
  minLat: 34.165, maxLat: 34.245,
  minLng: 108.860, maxLng: 109.010
};

const YANTA_LOCATIONS = [
  '雁塔区小寨十字', '大雁塔北广场', '曲江大悦城', '西安高新区咖啡街区', 
  '吉祥村', '陕西历史博物馆旁', '交大一附院附近', '电子城街道', 
  '鱼化寨', '曲江新区', '丈八北路', '太白南路'
];

// 真实图书种子数据 (15本核心，循环使用)
const BOOKS_SEED = [
  { name: '三体', author: '刘慈欣', category: '科幻/文学', isbn: '9787536692930', publisher: '重庆出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787536692930-L.jpg' },
  { name: '活着', author: '余华', category: '经典/文学', isbn: '9787506365437', publisher: '作家出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787506365437-L.jpg' },
  { name: '深入理解计算机系统', author: 'Bryant', category: '技术/计算机', isbn: '9787111544937', publisher: '机械工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787111544937-L.jpg' },
  { name: '代码大全', author: 'McConnell', category: '技术/工程', isbn: '9787121022982', publisher: '电子工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787121022982-L.jpg' },
  { name: '非暴力沟通', author: 'Luxemburg', category: '心理/人文', isbn: '9787508048352', publisher: '华夏出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787508048352-L.jpg' },
  { name: '算法导论', author: 'Cormen', category: '技术/算法', isbn: '9787111407010', publisher: '机械工业出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787111407010-L.jpg' },
  { name: '白夜行', author: '东野圭吾', category: '悬疑/文学', isbn: '9787544242516', publisher: '南海出版公司', cover: 'https://covers.openlibrary.org/b/isbn/9787544242516-L.jpg' },
  { name: '解忧杂货店', author: '东野圭吾', category: '治愈/文学', isbn: '9787544270878', publisher: '南海出版公司', cover: 'https://covers.openlibrary.org/b/isbn/9787544270878-L.jpg' },
  { name: '平凡的世界', author: '路遥', category: '经典/文学', isbn: '9787530211380', publisher: '北京十月文艺出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787530211380-L.jpg' },
  { name: '富爸爸穷爸爸', author: 'Kiyosaki', category: '经管/理财', isbn: '9787213019142', publisher: '四川文艺出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787213019142-L.jpg' },
  { name: '心理学与生活', author: 'Gerrig', category: '心理/社科', isbn: '9787115111302', publisher: '人民邮电出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787115111302-L.jpg' },
  { name: '艺术的故事', author: 'Gombrich', category: '艺术/设计', isbn: '9787532744312', publisher: '广西美术出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787532744312-L.jpg' },
  { name: '百年孤独', author: '马尔克斯', category: '经典/文学', isbn: '9787544253994', publisher: '南海出版公司', cover: 'https://covers.openlibrary.org/b/isbn/9787544253994-L.jpg' },
  { name: '设计心理学', author: 'Norman', category: '艺术/设计', isbn: '9787508647395', publisher: '中信出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787508647395-L.jpg' },
  { name: '乌合之众', author: '勒庞', category: '社科/人文', isbn: '9787801093660', publisher: '中央编译出版社', cover: 'https://covers.openlibrary.org/b/isbn/9787801093660-L.jpg' }
];

const NICKNAMES = ['书海拾贝', '雁塔墨客', '曲江书友', '纸上乾坤', '墨香长安', '悦读人生', '古城书虫', '高新读者', '晨曦读本', '流转经年', '文心雕龙', '书林漫步', '阅尽繁华', '墨笔生花', '书情画意', '文海拾珠', '智慧之光', '求知若渴', '温故知新', '学海无涯', '开卷有益', '书山有路', '勤学好问', '不耻下问', '韦编三绝', '悬梁刺股', '博览群书', '万卷书屋', '格物致知', '诚意正心'];

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
    connectionLimit: 10
  });

  console.log('🚀 开始执行 500 本书籍及 30 个特定账户录入任务...');

  try {
    // 1. 创建 30 个特定格式账户 (3220561003-3220561032)
    const userIds = [];
    const startUsername = 3220561003;
    for (let i = 0; i < 30; i++) {
      const username = String(startUsername + i);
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
    console.log(`✅ 30 个特定账户已准备就绪 (${startUsername} - ${startUsername + 29})`);

    // 2. 初始化基础书库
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
    console.log(`✅ 基础书库同步完成: ${bookBaseIds.length} 本真实书籍`);

    // 3. 发布数据生成 (每人 3 售 2 求)
    let totalPublished = 0;
    const allInsertedPubIds = [];

    for (const uid of userIds) {
      for (let j = 0; j < 5; j++) {
        const isSell = j < 3; // 前3个出售，后2个求购
        const bookIdx = Math.floor(Math.random() * BOOKS_SEED.length);
        const bookMeta = BOOKS_SEED[bookIdx];
        
        const [r] = await pool.query(
          `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            uid, bookBaseIds[bookIdx], isSell ? 0 : 1, 
            isSell ? (Math.floor(Math.random() * 3) + 7) : 9, 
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
    console.log(`✅ 初始 150 条 (30人 x 5条) 雁塔区发布已完成`);

    // 4. 补充至 500 条市场数据
    const remaining = 500 - totalPublished;
    for (let k = 0; k < remaining; k++) {
      const uid = userIds[Math.floor(Math.random() * userIds.length)];
      const bookIdx = Math.floor(Math.random() * BOOKS_SEED.length);
      const bookMeta = BOOKS_SEED[bookIdx];
      
      const [r] = await pool.query(
        `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          uid, bookBaseIds[bookIdx], Math.random() > 0.3 ? 0 : 1, 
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
    console.log(`✅ 市场书籍总量已补充至 500 条`);

    // 5. 账户书架初始化 (每人 6 本多样化书籍)
    for (const uid of userIds) {
      const shuffledPubs = [...allInsertedPubIds].sort(() => 0.5 - Math.random());
      const selectedPubs = shuffledPubs.slice(0, 6);
      
      for (let s = 0; s < 6; s++) {
        const pubId = selectedPubs[s];
        const shelfType = Math.floor(Math.random() * 4) + 1;
        const tag = ['收藏', '我的求购', '未出售', '未收货'][shelfType - 1];
        const color = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0'][shelfType - 1];
        
        await pool.query(
          'INSERT IGNORE INTO user_bookshelf (user_id, publish_id, shelf_type, tag_text, tag_color) VALUES (?, ?, ?, ?, ?)',
          [uid, pubId, shelfType, tag, color]
        );
      }
    }
    console.log(`✅ 30 个账户的书架数据 (180条) 已录入完成`);

    // 6. 生成 873 条已完成订单及 3D 轨迹 (用于大屏演示)
    // 清理旧统计
    await pool.query('DELETE FROM transaction_track');
    await pool.query('DELETE FROM order_info');
    await pool.query('DELETE FROM carbon_stats');

    for (let i = 0; i < 873; i++) {
      const buyer = userIds[Math.floor(Math.random() * userIds.length)];
      const pubId = allInsertedPubIds[Math.floor(Math.random() * allInsertedPubIds.length)];
      const [[pub]] = await pool.query('SELECT user_id, price FROM book_publish WHERE publish_id = ?', [pubId]);
      
      const orderNo = `ORDER${Date.now()}${i}`;
      const [orderRes] = await pool.query(
        `INSERT INTO order_info (order_no, buyer_id, seller_id, publish_id, order_amount, order_status, create_time, receive_time)
         VALUES (?, ?, ?, ?, ?, 3, NOW(), NOW())`,
        [orderNo, buyer, pub.user_id, pubId, pub.price]
      );
      
      // 生成轨迹坐标 (从雁塔出发辐射全国)
      const sLat = YANTA_BOUNDS.minLat + (YANTA_BOUNDS.maxLat - YANTA_BOUNDS.minLat) / 2;
      const sLng = YANTA_BOUNDS.minLng + (YANTA_BOUNDS.maxLng - YANTA_BOUNDS.minLng) / 2;
      const eLat = 20 + Math.random() * 25; 
      const eLng = 80 + Math.random() * 40;

      await pool.query(
        `INSERT INTO transaction_track (order_id, start_location, end_location, start_longitude, start_latitude, end_longitude, end_latitude, map_level)
         VALUES (?, '西安雁塔', '流转目的地', ?, ?, ?, ?, 1)`,
        [orderRes.insertId, sLng, sLat, eLng, eLat]
      );

      await pool.query(
        `INSERT INTO carbon_stats (save_trees, reduce_carbon, save_money, total_books) VALUES (?, ?, ?, 1)`,
        [0.066, 5.5, pub.price]
      );
    }
    console.log(`✅ 873 条已完成订单及 3D 轨迹数据已同步录入`);

    console.log('\n✨ 所有数据录入任务全部圆满完成！');
    console.log('📊 最终统计：30 个账户, 500 条发布, 873 条已成交订单。');
  } catch (err) {
    console.error('❌ 录入失败:', err.message);
  } finally {
    await pool.end();
  }
}

run();
