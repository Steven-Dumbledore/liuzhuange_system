const crypto = require('crypto');
const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * SHA1 加密辅助函数
 */
function sha1(str) {
  if (!str) return '';
  return crypto.createHash('sha1').update(String(str).trim()).digest('hex');
}

/**
 * 管理员：用户列表
 */
async function userList(req, res) {
  try {
    const { keyword, status, page = 1, pageSize = 10 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    let where = '1=1';
    const params = [];
    if (keyword) {
      where += ' AND (username LIKE ? OR nickname LIKE ? OR phone LIKE ?)';
      const k = `%${keyword}%`;
      params.push(k, k, k);
    }
    if (status !== undefined && status !== '') {
      where += ' AND status = ?';
      params.push(parseInt(status, 10));
    }
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM sys_user WHERE user_type = 0 AND ${where}`,
      params
    );
    const [rows] = await db.query(
      `SELECT user_id, username, nickname, phone, email, user_type, status, create_time
       FROM sys_user WHERE user_type = 0 AND ${where}
       ORDER BY create_time DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return success(res, { list: rows, total, page: parseInt(page, 10), pageSize: limit });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 封禁/解封用户
 */
async function setUserStatus(req, res) {
  try {
    const userId = req.params.userId;
    const { status } = req.body;
    if (status === undefined) return fail(res, 'status 必填');
    const [u] = await db.query('SELECT user_type FROM sys_user WHERE user_id = ?', [userId]);
    if (u.length === 0) return fail(res, '用户不存在');
    if (u[0].user_type === 1) return fail(res, '不能操作管理员账号');
    await db.query('UPDATE sys_user SET status = ? WHERE user_id = ?', [parseInt(status, 10), userId]);
    return success(res, null, '操作成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 删除用户
 */
async function deleteUser(req, res) {
  try {
    const userId = req.params.userId;
    const [u] = await db.query('SELECT user_type FROM sys_user WHERE user_id = ?', [userId]);
    if (u.length === 0) return fail(res, '用户不存在');
    if (u[0].user_type === 1) return fail(res, '不能删除管理员账号');
    await db.query('DELETE FROM sys_user WHERE user_id = ?', [userId]);
    return success(res, null, '已删除');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '删除失败');
  }
}

/**
 * 发布管理列表
 */
async function publishList(req, res) {
  try {
    const { keyword, status, page = 1, pageSize = 10 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    let where = '1=1';
    const params = [];
    if (keyword) {
      where += ' AND (bb.book_name LIKE ? OR bb.isbn LIKE ?)';
      const k = `%${keyword}%`;
      params.push(k, k);
    }
    if (status !== undefined && status !== '') {
      where += ' AND bp.status = ?';
      params.push(parseInt(status, 10));
    }
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM book_publish bp LEFT JOIN book_base bb ON bp.book_id = bb.book_id WHERE ${where}`,
      params
    );
    const [rows] = await db.query(
      `SELECT bp.publish_id, bp.user_id, bp.publish_type, bp.price, bp.status, bp.create_time,
       bb.book_name, bb.isbn, bb.book_category, u.nickname AS publisher_nickname
       FROM book_publish bp
       LEFT JOIN book_base bb ON bp.book_id = bb.book_id
       LEFT JOIN sys_user u ON bp.user_id = u.user_id
       WHERE ${where}
       ORDER BY bp.create_time DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return success(res, { list: rows, total, page: parseInt(page, 10), pageSize: limit });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 删除发布
 */
async function deletePublish(req, res) {
  try {
    const publishId = req.params.publishId;
    const [r] = await db.query('DELETE FROM book_publish WHERE publish_id = ?', [publishId]);
    if (r.affectedRows === 0) return fail(res, '发布不存在');
    return success(res, null, '已删除');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '删除失败');
  }
}

/**
 * 初始化管理员账号
 * 强制确保有一个明文 'admin' 账号，密码为 SHA1('123456')
 */
async function ensureAdmin() {
  const username = 'admin';
  const password = '123456';
  const enPass = sha1(password);

  // 1. 检查是否存在明文 'admin'
  const [rows] = await db.query("SELECT user_id FROM sys_user WHERE username = ?", [username]);
  
  if (rows.length > 0) {
    // 如果存在明文 admin，重置其密码为 123456 的 SHA1，确保能登录
    await db.query("UPDATE sys_user SET password = ? WHERE user_id = ?", [enPass, rows[0].user_id]);
    console.log(`[INIT] 管理员账号已校准: ${username} / ${password}`);
    return;
  }

  // 2. 检查是否存在 SHA1 加密后的 'admin' (针对旧数据清理)
  const oldEnUser = crypto.createHash('sha1').update('admin').digest('hex');
  const [oldRows] = await db.query("SELECT user_id FROM sys_user WHERE username = ?", [oldEnUser]);
  
  if (oldRows.length > 0) {
    // 将旧的加密用户名修改为明文
    await db.query("UPDATE sys_user SET username = ?, password = ? WHERE user_id = ?", [username, enPass, oldRows[0].user_id]);
    console.log(`[INIT] 旧版管理员账号已修复为明文: ${username} / ${password}`);
    return;
  }

  // 3. 都不存在则新建
  await db.query(
    "INSERT INTO sys_user (username, password, nickname, user_type, status) VALUES (?, ?, '系统管理员', 1, 0)",
    [username, enPass]
  );
  console.log(`[INIT] 管理员账号已创建: ${username} / ${password}`);
}

module.exports = {
  userList,
  setUserStatus,
  deleteUser,
  publishList,
  deletePublish,
  ensureAdmin,
};
