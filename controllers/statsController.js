const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 获取大屏统计概况（基于订单表）
 * GET /api/stats/overview
 */
async function getOverview(req, res) {
  try {
    // 1. 图书分类热度统计（基于已成交订单）
    const [categoryRows] = await db.query(`
      SELECT bb.book_category as name, COUNT(o.order_id) as value
      FROM order_info o
      JOIN book_publish bp ON o.publish_id = bp.publish_id
      JOIN book_base bb ON bp.book_id = bb.book_id
      WHERE o.order_status = 3
      GROUP BY bb.book_category
      ORDER BY value DESC
      LIMIT 5
    `);

    // 2. 书籍成色比例统计（基于市场在售书籍，确保实时性）
    const [conditionRows] = await db.query(`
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

    // 3. 汇总数据
    return success(res, {
      categoryHot: categoryRows,
      conditionRatio: conditionRows
    });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '统计查询失败');
  }
}

module.exports = { getOverview };
