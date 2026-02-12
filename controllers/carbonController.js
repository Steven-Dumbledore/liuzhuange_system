const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 首页减碳数据看板（累计）
 * GET /api/carbon/stats
 */
async function stats(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT
        COALESCE(SUM(save_trees), 0) AS save_trees,
        COALESCE(SUM(reduce_carbon), 0) AS reduce_carbon,
        COALESCE(SUM(save_money), 0) AS save_money,
        COALESCE(SUM(total_books), 0) AS total_books
       FROM carbon_stats`
    );
    return success(res, rows[0] || { save_trees: 0, reduce_carbon: 0, save_money: 0, total_books: 0 });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

module.exports = { stats };
