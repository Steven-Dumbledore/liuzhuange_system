const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'liuzhuange',
  });

  try {
    // 检查列是否存在
    const [columns] = await pool.query("SHOW COLUMNS FROM book_publish LIKE 'image_url'");
    if (columns.length === 0) {
      await pool.query("ALTER TABLE book_publish ADD COLUMN image_url VARCHAR(255) DEFAULT NULL AFTER price");
      console.log('Successfully added image_url column to book_publish table.');
    } else {
      console.log('image_url column already exists.');
    }
  } catch (err) {
    console.error('Error updating schema:', err.message);
  } finally {
    await pool.end();
  }
}

run();
