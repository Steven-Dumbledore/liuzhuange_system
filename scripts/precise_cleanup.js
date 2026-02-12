const db = require('../config/db');

async function preciseCleanup() {
  try {
    console.log('正在执行精准清理旧批量数据...');
    
    // 1. 查找满足特征的旧数据 ID
    const [rows] = await db.query(`
      SELECT bp.publish_id 
      FROM book_publish bp
      LEFT JOIN book_base bb ON bp.book_id = bb.book_id
      WHERE bp.location LIKE '%雁塔校区附近%' 
         OR bp.location = '西安理工大学雁塔校区'
         OR bp.description LIKE '%同校同学自提%'
         OR bb.author = '校园作者'
         OR bb.publisher = '校内出版'
    `);
    
    const ids = rows.map(r => r.publish_id);
    
    if (ids.length > 0) {
      // 2. 级联删除关联表记录
      await db.query("DELETE FROM user_bookshelf WHERE publish_id IN (?)", [ids]);
      await db.query("DELETE FROM order_info WHERE publish_id IN (?)", [ids]);
      await db.query("DELETE FROM transaction_track WHERE order_id IN (SELECT order_id FROM order_info WHERE publish_id IN (?))", [ids]);
      
      // 3. 删除发布记录
      const [r] = await db.query("DELETE FROM book_publish WHERE publish_id IN (?)", [ids]);
      console.log(`清理完成：已物理删除 ${r.affectedRows} 条冗余发布记录及其关联。`);
    } else {
      console.log('未发现满足旧批量特征的数据，无需清理。');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('精准清理失败:', err);
    process.exit(1);
  }
}

preciseCleanup();
