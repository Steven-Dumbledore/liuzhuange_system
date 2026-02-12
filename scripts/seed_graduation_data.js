const mysql = require('mysql2/promise');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const sha1 = (str) => crypto.createHash('sha1').update(String(str).trim()).digest('hex');

// 西安各校区/商圈坐标范围 (模拟真实分布)
const LOCATIONS = [
  { name: '长安校区图书馆', lat: 34.153, lng: 108.905 },
  { name: '雁塔校区教学楼', lat: 34.221, lng: 108.945 },
  { name: '小寨十字', lat: 34.222, lng: 108.947 },
  { name: '曲江海洋极地公园旁', lat: 34.208, lng: 108.968 },
  { name: '高新大都荟', lat: 34.232, lng: 108.887 },
  { name: '西北工业大学友谊校区', lat: 34.241, lng: 108.915 },
  { name: '西安交通大学兴庆校区', lat: 34.245, lng: 108.985 }
];

const CATEGORIES = ['计算机', '文学', '心理学', '艺术', '经管', '考研资料', '外语'];

// 兜底真实书籍种子（来自仓库 seed_final_data.js，确保“真实存在”+有封面 URL）
const FALLBACK_BOOKS = [
  { book_name: '三体', author: '刘慈欣', book_category: '科幻/文学', isbn: '9787536692930', publisher: '重庆出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787536692930-L.jpg' },
  { book_name: '活着', author: '余华', book_category: '经典/文学', isbn: '9787506365437', publisher: '作家出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787506365437-L.jpg' },
  { book_name: '深入理解计算机系统', author: 'Bryant', book_category: '技术/计算机', isbn: '9787111544937', publisher: '机械工业出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787111544937-L.jpg' },
  { book_name: '代码大全', author: 'McConnell', book_category: '技术/工程', isbn: '9787121022982', publisher: '电子工业出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787121022982-L.jpg' },
  { book_name: '非暴力沟通', author: 'Luxemburg', book_category: '心理/人文', isbn: '9787508048352', publisher: '华夏出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787508048352-L.jpg' },
  { book_name: '算法导论', author: 'Cormen', book_category: '技术/算法', isbn: '9787111407010', publisher: '机械工业出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787111407010-L.jpg' },
  { book_name: '白夜行', author: '东野圭吾', book_category: '悬疑/文学', isbn: '9787544242516', publisher: '南海出版公司', image_url: 'https://covers.openlibrary.org/b/isbn/9787544242516-L.jpg' },
  { book_name: '解忧杂货店', author: '东野圭吾', book_category: '治愈/文学', isbn: '9787544270878', publisher: '南海出版公司', image_url: 'https://covers.openlibrary.org/b/isbn/9787544270878-L.jpg' },
  { book_name: '平凡的世界', author: '路遥', book_category: '经典/文学', isbn: '9787530211380', publisher: '北京十月文艺出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787530211380-L.jpg' },
  { book_name: '富爸爸穷爸爸', author: 'Kiyosaki', book_category: '经管/理财', isbn: '9787213019142', publisher: '四川文艺出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787213019142-L.jpg' },
  { book_name: '心理学与生活', author: 'Gerrig', book_category: '心理/社科', isbn: '9787115111302', publisher: '人民邮电出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787115111302-L.jpg' },
  { book_name: '艺术的故事', author: 'Gombrich', book_category: '艺术/设计', isbn: '9787532744312', publisher: '广西美术出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787532744312-L.jpg' },
  { book_name: '百年孤独', author: '马尔克斯', book_category: '经典/文学', isbn: '9787544253994', publisher: '南海出版公司', image_url: 'https://covers.openlibrary.org/b/isbn/9787544253994-L.jpg' },
  { book_name: '设计心理学', author: 'Norman', book_category: '艺术/设计', isbn: '9787508647395', publisher: '中信出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787508647395-L.jpg' },
  { book_name: '乌合之众', author: '勒庞', book_category: '社科/人文', isbn: '9787801093660', publisher: '中央编译出版社', image_url: 'https://covers.openlibrary.org/b/isbn/9787801093660-L.jpg' }
];

async function fetchBooksFromOpenLibrary(limit = 500) {
  console.log(`🌐 正在从 Open Library 获取 ${limit} 本真实书籍数据...`);
  const subjects = ['computer', 'literature', 'history', 'science', 'art', 'economics', 'psychology'];
  const catMap = {
    'computer': '计算机', 'literature': '文学', 'history': '人文',
    'science': '科普', 'art': '艺术', 'economics': '经管', 'psychology': '心理学'
  };

  const byIsbn = new Map();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    for (const subject of subjects) {
      if (byIsbn.size >= limit) break;

      const url = `https://openlibrary.org/search.json?subject=${subject}&limit=100`;
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const docs = Array.isArray(data.docs) ? data.docs : [];

      for (const doc of docs) {
        if (byIsbn.size >= limit) break;
        if (!doc || !doc.title || !doc.isbn || !doc.isbn.length) continue;

        const isbn = String(doc.isbn[0]);
        if (!isbn) continue;
        if (byIsbn.has(isbn)) continue;

        byIsbn.set(isbn, {
          isbn,
          book_name: String(doc.title).trim(),
          author: doc.author_name && doc.author_name.length ? String(doc.author_name[0]).trim() : '未知作者',
          publisher: doc.publisher && doc.publisher.length ? String(doc.publisher[0]).trim() : '未知出版社',
          book_category: catMap[subject] || '其他',
          image_url: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
        });
      }

      console.log(`✅ 已获取 subject=${subject} 累计 ${byIsbn.size} 本`);
    }
  } catch (error) {
    console.warn(`⚠️ Open Library 拉取失败，将使用本地真实书籍种子兜底：${error.message}`);
    return [];
  } finally {
    clearTimeout(timeout);
  }

  return Array.from(byIsbn.values()).slice(0, limit);
}

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
    connectionLimit: 10
  });

  try {
    // 1. 批量创建/获取 48 个用户 (3220561003-3220561050)
    console.log('👤 正在初始化 48 个测试账号...');
    const userIds = [];
    for (let i = 3220561003; i <= 3220561050; i++) {
      const username = String(i);
      const [r] = await pool.query(
        'INSERT INTO sys_user (username, password, nickname, user_type, status) VALUES (?, ?, ?, 0, 0) ON DUPLICATE KEY UPDATE user_id=user_id',
        [username, sha1('123456'), `用户${username.slice(-4)}`]
      );
      if (r.insertId) userIds.push(r.insertId);
      else {
        const [existing] = await pool.query('SELECT user_id FROM sys_user WHERE username = ?', [username]);
        userIds.push(existing[0].user_id);
      }
    }
    console.log(`✅ 账号准备就绪，共计 ${userIds.length} 个`);

    // 2. 获取真实书籍数据（优先 Open Library，失败则用本地兜底种子）
    let books = await fetchBooksFromOpenLibrary(500);
    if (!books || books.length === 0) {
      console.warn('⚠️ 未能从 Open Library 获取数据，改用本地真实书籍种子（会有重复，但保证有封面图）。');
      books = FALLBACK_BOOKS;
    }
    if (!books || books.length === 0) {
      throw new Error('无法获取任何书籍数据（Open Library 失败 + 本地兜底为空）');
    }

    // 3. 批量写入 book_base 并发布
    console.log('📚 正在发布书籍到市场...');
    let successCount = 0;
    for (let i = 0; i < 500; i++) {
      const bookData = books[i % books.length];
      const userId = userIds[i % userIds.length]; // 均匀分配给 48 个用户
      
      // 写入基础书库
      const [bRes] = await pool.query(
        'INSERT INTO book_base (isbn, book_name, book_category, author, publisher) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE book_id=book_id',
        [bookData.isbn, bookData.book_name, bookData.book_category, bookData.author, bookData.publisher]
      );
      
      let bookId = bRes.insertId;
      if (!bookId) {
        const [existing] = await pool.query('SELECT book_id FROM book_base WHERE isbn = ?', [bookData.isbn]);
        bookId = existing[0].book_id;
      }

      // 发布到市场
      const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
      const price = (Math.random() * 50 + 5).toFixed(2);
      const condition = Math.floor(Math.random() * 5) + 5; // 5-9成新
      
      const [pRes] = await pool.query(
        `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, description, status)
         VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          userId, bookId, condition, price, bookData.image_url,
          loc.name, (loc.lng + (Math.random()-0.5)*0.01).toFixed(6), (loc.lat + (Math.random()-0.5)*0.01).toFixed(6),
          `这是一本真实的《${bookData.book_name}》，保存完好，欢迎咨询。`
        ]
      );

      // 同步到书架
      await pool.query(
        'INSERT IGNORE INTO user_bookshelf (user_id, publish_id, shelf_type, tag_color, tag_text) VALUES (?, ?, 3, "#FF9800", "未出售")',
        [userId, pRes.insertId]
      );

      successCount++;
      if (successCount % 50 === 0) console.log(`📈 已发布 ${successCount}/500 本...`);
    }

    console.log(`\n✨ 任务完成！`);
    console.log(`📊 统计结果：`);
    console.log(`- 新增/验证账号: 48 个`);
    console.log(`- 成功发布书籍: ${successCount} 本`);
    console.log(`- 书籍涵盖分类: ${CATEGORIES.join(', ')}`);

  } catch (error) {
    console.error('❌ 脚本执行崩溃:', error);
  } finally {
    await pool.end();
  }
}

run();
