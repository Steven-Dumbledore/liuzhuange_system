const db = require('../config/db');
const { success, fail } = require('../utils/response');

// shelf_type: 1-收藏 2-我的求购 3-未出售 4-未收货
const TAG_MAP = {
  1: { color: '#4CAF50', text: '收藏' },
  2: { color: '#2196F3', text: '求购' },
  3: { color: '#FF9800', text: '未出售' },
  4: { color: '#9C27B0', text: '未收货' },
};

/**
 * 我的书架列表（按类型筛选）
 * GET /api/bookshelf?shelfType=1&page=1&pageSize=10
 */
async function list(req, res) {
  try {
    const userId = req.user.user_id;
    const { shelfType, page = 1, pageSize = 10 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(50, Math.max(1, parseInt(pageSize, 10)));

    let where = 'ub.user_id = ?';
    const params = [userId];
    if (shelfType !== undefined && shelfType !== '') {
      where += ' AND ub.shelf_type = ?';
      params.push(parseInt(shelfType, 10));
    }

    const countSql = `SELECT COUNT(*) AS total FROM user_bookshelf ub WHERE ${where}`;
    const [[{ total }]] = await db.query(countSql, params);

    const listSql = `SELECT ub.shelf_id, ub.publish_id, ub.shelf_type, ub.tag_color, ub.tag_text, ub.create_time,
      bp.user_id, bp.publish_type, bp.book_condition, bp.price, bp.location, bp.status AS publish_status,
      bb.book_name, bb.isbn, bb.book_category, bb.author,
      u.nickname
      FROM user_bookshelf ub
      JOIN book_publish bp ON ub.publish_id = bp.publish_id
      JOIN book_base bb ON bp.book_id = bb.book_id
      JOIN sys_user u ON bp.user_id = u.user_id
      WHERE ${where}
      ORDER BY ub.create_time DESC
      LIMIT ? OFFSET ?`;
    const [rows] = await db.query(listSql, [...params, limit, offset]);

    return success(res, { list: rows, total, page: parseInt(page, 10), pageSize: limit });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 添加到书架
 * POST /api/bookshelf
 * body: publish_id, shelf_type(1收藏2求购3未出售4未收货), tag_color?, tag_text?
 */
async function add(req, res) {
  try {
    const userId = req.user.user_id;
    const { publish_id, shelf_type, tag_color, tag_text } = req.body;
    if (!publish_id || shelf_type === undefined) {
      return fail(res, 'publish_id 和 shelf_type 必填');
    }
    const def = TAG_MAP[shelf_type] || { color: '#757575', text: '书架' };
    const color = tag_color || def.color;
    const text = tag_text || def.text;

    const [exist] = await db.query(
      'SELECT shelf_id FROM user_bookshelf WHERE user_id = ? AND publish_id = ? AND shelf_type = ?',
      [userId, publish_id, shelf_type]
    );
    if (exist.length > 0) {
      return fail(res, '已在书架中');
    }

    await db.query(
      'INSERT INTO user_bookshelf (user_id, publish_id, shelf_type, tag_color, tag_text) VALUES (?, ?, ?, ?, ?)',
      [userId, publish_id, shelf_type, color, text]
    );
    return success(res, null, '已加入书架');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '添加失败');
  }
}

/**
 * 更新书架项（彩带颜色、文字）
 * PUT /api/bookshelf/:shelfId
 */
async function update(req, res) {
  try {
    const userId = req.user.user_id;
    const shelfId = req.params.shelfId;
    const { tag_color, tag_text } = req.body;
    const [s] = await db.query('SELECT shelf_id FROM user_bookshelf WHERE shelf_id = ? AND user_id = ?', [shelfId, userId]);
    if (s.length === 0) return fail(res, '书架项不存在');
    const updates = [];
    const params = [];
    if (tag_color !== undefined) { updates.push('tag_color = ?'); params.push(tag_color); }
    if (tag_text !== undefined) { updates.push('tag_text = ?'); params.push(tag_text); }
    if (updates.length === 0) return success(res, null, '无修改');
    params.push(shelfId);
    await db.query(`UPDATE user_bookshelf SET ${updates.join(', ')} WHERE shelf_id = ?`, params);
    return success(res, null, '更新成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '更新失败');
  }
}

/**
 * 从书架移除
 * DELETE /api/bookshelf/:shelfId
 */
async function remove(req, res) {
  try {
    const userId = req.user.user_id;
    const shelfId = req.params.shelfId;
    const [r] = await db.query('DELETE FROM user_bookshelf WHERE shelf_id = ? AND user_id = ?', [shelfId, userId]);
    if (r.affectedRows === 0) return fail(res, '书架项不存在');
    return success(res, null, '已移除');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '移除失败');
  }
}

module.exports = { list, add, update, remove };
