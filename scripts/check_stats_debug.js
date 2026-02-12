const db = require('../config/db');

async function checkStats() {
  try {
    const [rows] = await db.query(`
      SELECT 
        CASE 
          WHEN book_condition = 10 THEN '全新'
          WHEN book_condition >= 9 THEN '九成新'
          WHEN book_condition >= 8 THEN '八成新'
          ELSE '其他'
        END as name,
        COUNT(publish_id) as value
      FROM book_publish
      WHERE status = 0
      GROUP BY name
    `);
    console.log('--- DB Statistics Results ---');
    console.log(JSON.stringify(rows, null, 2));
    
    const [total] = await db.query('SELECT COUNT(*) as count FROM book_publish WHERE status = 0');
    console.log('Total active books:', total[0].count);
    
    process.exit(0);
  } catch (err) {
    console.error('Database check failed:', err);
    process.exit(1);
  }
}

checkStats();
