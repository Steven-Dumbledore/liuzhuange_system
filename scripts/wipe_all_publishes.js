const db = require('../config/db');

async function wipeAll() {
  try {
    console.log('⚠️ 正在执行全量数据清空操作...');

    // 1. 清空流转轨迹 (依赖订单)
    await db.query("DELETE FROM transaction_track");
    console.log('- 已清空 transaction_track');

    // 2. 清空订单信息 (依赖发布)
    await db.query("DELETE FROM order_info");
    console.log('- 已清空 order_info');

    // 3. 清空用户书架关联
    await db.query("DELETE FROM user_bookshelf");
    console.log('- 已清空 user_bookshelf');

    // 4. 清空推荐偏好记录 (可能含 publish_id)
    await db.query("DELETE FROM user_recommend_preference");
    console.log('- 已清空 user_recommend_preference');

    // 5. 核心：清空所有发布书籍
    const [r] = await db.query("DELETE FROM book_publish");
    console.log(`- 已成功物理删除 ${r.affectedRows} 条书籍发布记录。`);

    console.log('✅ 全量清理完成。书籍市场、地图标记、首页推荐现已全部清空。');
    process.exit(0);
  } catch (err) {
    console.error('❌ 清理失败:', err);
    process.exit(1);
  }
}

wipeAll();
