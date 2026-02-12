const db = require('../config/db');

async function cleanup() {
  try {
    console.log('开始清理冗余数据...');
    
    // 1. 删除之前生成的 100 条及其关联
    const [rows] = await db.query("SELECT publish_id FROM book_publish WHERE location LIKE '%西安理工大学%'");
    const ids = rows.map(r => r.publish_id);
    
    if (ids.length > 0) {
      await db.query("DELETE FROM user_bookshelf WHERE publish_id IN (?)", [ids]);
      await db.query("DELETE FROM order_info WHERE publish_id IN (?)", [ids]);
      await db.query("DELETE FROM transaction_track WHERE order_id IN (SELECT order_id FROM order_info WHERE publish_id IN (?))", [ids]);
      await db.query("DELETE FROM book_publish WHERE publish_id IN (?)", [ids]);
      console.log(`已成功删除 ${ids.length} 条旧数据。`);
    } else {
      console.log('未发现需要清理的校园书籍数据。');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('清理失败:', err);
    process.exit(1);
  }
}

cleanup();
