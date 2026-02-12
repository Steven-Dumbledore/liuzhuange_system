const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function fixSchema() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
  });

  try {
    console.log('--- 正在补全数据库字段 ---');
    
    // 检查并添加 image_url 到 book_publish
    const [columns] = await pool.query('SHOW COLUMNS FROM book_publish');
    const hasImageUrl = columns.some(c => c.Field === 'image_url');
    
    if (!hasImageUrl) {
      await pool.query('ALTER TABLE `book_publish` ADD COLUMN `image_url` VARCHAR(255) DEFAULT NULL COMMENT "书籍图片URL" AFTER `price`');
      console.log('[√] 已成功为 book_publish 表增加 image_url 字段');
    } else {
      console.log('[!] image_url 字段已存在，无需添加');
    }

    console.log('--- 数据库补全任务完成 ---');
  } catch (err) {
    console.error('数据库更新失败:', err.message);
  } finally {
    await pool.end();
  }
}

fixSchema();
