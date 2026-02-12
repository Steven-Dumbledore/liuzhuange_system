const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// 多源封面策略 + 本地备用图
const COVER_SOURCES = [
  (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
  (isbn) => `https://images-na.ssl-images-amazon.com/images/P/${isbn}.01.LZZZZZZZ.jpg`,
  (isbn) => `http://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`, // 降级到 M 尺寸
];

// 并发控制
class ConcurrencyController {
  constructor(limit = 5) {
    this.limit = limit;
    this.running = 0;
    this.queue = [];
  }

  async run(task) {
    while (this.running >= this.limit) {
      await new Promise(resolve => this.queue.push(resolve));
    }
    this.running++;
    try {
      return await task();
    } finally {
      this.running--;
      const resolve = this.queue.shift();
      if (resolve) resolve();
    }
  }
}

// 优化的图片下载函数
async function downloadImage(isbn, fullPath, timeout = 8000) {
  for (let i = 0; i < COVER_SOURCES.length; i++) {
    const url = COVER_SOURCES[i](isbn);
    const protocol = url.startsWith('https') ? https : http;
    
    try {
      const success = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          request.destroy();
          reject(new Error('Timeout'));
        }, timeout);

        const request = protocol.get(url, { 
          timeout: timeout,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        }, (res) => {
          clearTimeout(timer);
          
          // 检查状态码和内容类型
          if (res.statusCode === 200 && 
              res.headers['content-type']?.startsWith('image/')) {
            
            const fileStream = fs.createWriteStream(fullPath);
            let size = 0;
            
            res.on('data', (chunk) => {
              size += chunk.length;
              // 如果图片太小,可能是占位图
              if (size > 500) { 
                fileStream.write(chunk);
              }
            });
            
            res.on('end', () => {
              fileStream.end();
              if (size > 500) {
                resolve(true);
              } else {
                fs.unlinkSync(fullPath);
                resolve(false);
              }
            });
            
            fileStream.on('error', (err) => {
              fs.unlinkSync(fullPath);
              reject(err);
            });
          } else {
            resolve(false);
          }
        });

        request.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });

      if (success) {
        console.log(`  ✓ 封面下载成功: ${isbn} (源${i + 1})`);
        return true;
      }
    } catch (e) {
      // 静默处理,尝试下一个源
      continue;
    }
  }
  
  return false;
}

// 批量插入优化
async function batchInsertBooks(bookData) {
  if (bookData.length === 0) return;
  
  const values = bookData.map(book => [
    book.userId, book.bookId, book.publishType, book.condition,
    book.price, book.location, book.longitude, book.latitude,
    book.province, book.city, book.status, book.imageUrl, book.description
  ]);
  
  const sql = `INSERT INTO book_publish 
    (user_id, book_id, publish_type, book_condition, price, location, 
     longitude, latitude, province, city, status, image_url, description) 
    VALUES ?`;
  
  await db.query(sql, [values]);
}

async function seed() {
  try {
    console.log('🚀 开始数据生成任务...\n');
    
    // 1. 获取用户
    const [users] = await db.query('SELECT user_id FROM sys_user WHERE user_type = 0 LIMIT 10');
    const uIds = users.map(u => u.user_id);
    
    if (uIds.length === 0) {
      console.error('❌ 未找到普通用户,请先注册账户。');
      process.exit(1);
    }
    console.log(`✓ 找到 ${uIds.length} 个用户账号\n`);

    // 2. 书籍种子库
    const baseBookPool = [
      { name: '三体', author: '刘慈欣', cat: '科幻', isbn: '9787536692930' },
      { name: '活着', author: '余华', cat: '文学', isbn: '9787506365437' },
      { name: '解忧杂货店', author: '东野圭吾', cat: '文学', isbn: '9787544270878' },
      { name: '人类简史', author: '尤瓦尔·赫拉利', cat: '人文/社科', isbn: '9787508647357' },
      { name: '平凡的世界', author: '路遥', cat: '文学', isbn: '9787530215012' },
      { name: '围城', author: '钱钟书', cat: '文学', isbn: '9787020016129' },
      { name: '小王子', author: '圣埃克苏佩里', cat: '儿童', isbn: '9780156012195' }, // 使用国际版ISBN
      { name: '算法导论', author: 'Cormen', cat: '技术', isbn: '9787111407010' },
      { name: '心理学与生活', author: '格里格', cat: '心理', isbn: '9787115111302' },
      { name: '白夜行', author: '东野圭吾', cat: '文学', isbn: '9787544258609' },
      { name: '追风筝的人', author: '胡赛尼', cat: '文学', isbn: '9787208061644' },
      { name: '百年孤独', author: '马尔克斯', cat: '文学', isbn: '9787544253994' },
      { name: '影响力', author: '西奥迪尼', cat: '经管', isbn: '9787300124117' },
      { name: '原则', cat: '经管', author: '瑞·达利欧', isbn: '9787508682464' },
      { name: '自私的基因', author: '道金斯', cat: '科普', isbn: '9787563357192' },
      { name: '明朝那些事儿', author: '当年明月', cat: '历史', isbn: '9787505722460' },
      { name: '代码大全', author: 'McConnell', cat: '技术', isbn: '9787121000393' },
      { name: '瓦尔登湖', author: '梭罗', cat: '文学', isbn: '9787532742417' },
      { name: '沉默的大多数', author: '王小波', cat: '文学', isbn: '9787530216781' }
    ];

    const centerLng = 108.953;
    const centerLat = 34.228;
    const coverDir = path.join(__dirname, '../uploads/seed-covers');
    
    if (!fs.existsSync(coverDir)) {
      fs.mkdirSync(coverDir, { recursive: true });
    }

    // 3. 预处理基础书库
    console.log('📚 正在初始化基础书库...');
    const bookIdMap = new Map();
    
    for (const book of baseBookPool) {
      const [existing] = await db.query('SELECT book_id FROM book_base WHERE isbn = ?', [book.isbn]);
      
      if (existing.length > 0) {
        bookIdMap.set(book.isbn, existing[0].book_id);
      } else {
        const [result] = await db.query(
          'INSERT INTO book_base (book_name, book_category, author, isbn) VALUES (?, ?, ?, ?)',
          [book.name, book.cat, book.author, book.isbn]
        );
        bookIdMap.set(book.isbn, result.insertId);
      }
    }
    console.log(`✓ 基础书库准备完成,共 ${bookIdMap.size} 本\n`);

    // 4. 并发下载封面
    console.log('🖼️  正在下载封面图片...');
    const controller = new ConcurrencyController(3); // 限制并发数
    const downloadTasks = baseBookPool.map(book => 
      controller.run(async () => {
        const fullPath = path.join(coverDir, `${book.isbn}.jpg`);
        
        // 跳过已存在的
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).size > 500) {
          return { isbn: book.isbn, success: true, cached: true };
        }
        
        const success = await downloadImage(book.isbn, fullPath);
        return { isbn: book.isbn, success, cached: false };
      })
    );
    
    const downloadResults = await Promise.all(downloadTasks);
    const successCount = downloadResults.filter(r => r.success).length;
    const cachedCount = downloadResults.filter(r => r.cached).length;
    console.log(`✓ 封面下载完成: ${successCount} 成功 (${cachedCount} 缓存命中)\n`);

    // 5. 批量生成发布数据
    console.log('📤 正在生成 500 条发布记录...');
    const BATCH_SIZE = 50;
    let totalInserted = 0;
    
    for (let batch = 0; batch < Math.ceil(500 / BATCH_SIZE); batch++) {
      const batchData = [];
      
      for (let i = 0; i < BATCH_SIZE && totalInserted < 500; i++) {
        const index = totalInserted;
        const template = baseBookPool[index % baseBookPool.length];
        const uid = uIds[Math.floor(Math.random() * uIds.length)];
        const bid = bookIdMap.get(template.isbn);
        
        // 确定坐标
        let lng, lat, loc;
        if (index < 30) {
          lng = centerLng + (Math.random() - 0.5) * 0.01;
          lat = centerLat + (Math.random() - 0.5) * 0.01;
          loc = '西安理工大学雁塔校区附近';
        } else {
          lng = centerLng + (Math.random() - 0.5) * 0.5;
          lat = centerLat + (Math.random() - 0.5) * 0.5;
          loc = '西安市及周边';
        }
        
        const price = (15 + Math.random() * 100).toFixed(2);
        const fullPath = path.join(coverDir, `${template.isbn}.jpg`);
        const imageUrl = (fs.existsSync(fullPath) && fs.statSync(fullPath).size > 500)
          ? `/uploads/seed-covers/${template.isbn}.jpg`
          : null;
        
        batchData.push({
          userId: uid,
          bookId: bid,
          publishType: 0,
          condition: 9,
          price,
          location: loc,
          longitude: lng,
          latitude: lat,
          province: '陕西省',
          city: '西安市',
          status: 0,
          imageUrl,
          description: `【真实推荐】经典书籍《${template.name}》,现低价转让给爱书之人。`
        });
        
        totalInserted++;
      }
      
      await batchInsertBooks(batchData);
      console.log(`  进度: ${totalInserted}/500`);
    }
    
    console.log('\n✅ 任务完成!');
    console.log(`📊 统计:`);
    console.log(`   - 书籍发布: 500 条`);
    console.log(`   - 封面成功: ${successCount}/${baseBookPool.length}`);
    console.log(`   - 校区精准定位: 30 条`);
    
    process.exit(0);
  } catch (err) {
    console.error('\n❌ 执行失败:', err);
    process.exit(1);
  }
}

seed();