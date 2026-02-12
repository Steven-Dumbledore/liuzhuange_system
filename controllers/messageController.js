const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 发送消息
 * POST /api/message
 * body: receive_user_id, content, order_id?, publish_id?
 */
async function send(req, res) {
  try {
    const sendUserId = req.user.user_id;
    const { receive_user_id, msg_content, order_id, publish_id } = req.body;
    if (!receive_user_id || !msg_content) {
      return fail(res, '接收者和消息内容必填');
    }
    await db.query(
      'INSERT INTO message_info (send_user_id, receive_user_id, order_id, publish_id, msg_content, is_read, sender_deleted, receiver_deleted) VALUES (?, ?, ?, ?, ?, 0, 0, 0)',
      [sendUserId, receive_user_id, order_id || null, publish_id || null, msg_content]
    );
    return success(res, null, '发送成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '发送失败');
  }
}

/**
 * 当前用户的消息列表（与某人的会话或全部）
 * GET /api/message/list?targetUserId=&page=1&pageSize=20
 */
async function list(req, res) {
  try {
    const userId = req.user.user_id;
    const { targetUserId, page = 1, pageSize = 20 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(100, Math.max(1, parseInt(pageSize, 10)));

    let where = '(m.send_user_id = ? OR m.receive_user_id = ?)';
    const params = [userId, userId];
    if (targetUserId) {
      where += ' AND (m.send_user_id = ? OR m.receive_user_id = ?)';
      params.push(targetUserId, targetUserId);
    }
    // 过滤当前用户已删除的消息
    where += ' AND (CASE WHEN m.send_user_id = ? THEN m.sender_deleted ELSE m.receiver_deleted END) = 0';
    params.push(userId);

    const [rows] = await db.query(
      `SELECT m.msg_id, m.send_user_id, m.receive_user_id, m.order_id, m.publish_id, m.msg_content, m.is_read, m.create_time,
       sender.nickname AS send_nickname, receiver.nickname AS receive_nickname
       FROM message_info m
       JOIN sys_user sender ON m.send_user_id = sender.user_id
       JOIN sys_user receiver ON m.receive_user_id = receiver.user_id
       WHERE ${where}
       ORDER BY m.create_time DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM message_info m WHERE ${where}`,
      params
    );
    return success(res, { list: rows, total, page: parseInt(page, 10), pageSize: limit });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 标记已读
 * PUT /api/message/:msgId/read
 */
async function markRead(req, res) {
  try {
    const userId = req.user.user_id;
    const msgId = req.params.msgId;
    const [m] = await db.query('SELECT receive_user_id FROM message_info WHERE msg_id = ?', [msgId]);
    if (m.length === 0) return fail(res, '消息不存在');
    if (m[0].receive_user_id !== userId) return fail(res, '无权操作');
    await db.query('UPDATE message_info SET is_read = 1 WHERE msg_id = ?', [msgId]);
    return success(res, null, '已读');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 未读数量
 * GET /api/message/unread-count
 */
async function unreadCount(req, res) {
  try {
    const userId = req.user.user_id;
    const [[r]] = await db.query(
      'SELECT COUNT(*) AS count FROM message_info WHERE receive_user_id = ? AND is_read = 0',
      [userId]
    );
    return success(res, { count: r.count });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 删除会话（单方删除；双方都删则物理删除）
 * DELETE /api/message/conversation/:targetUserId
 */
async function deleteConversation(req, res) {
  const connection = await db.getConnection();
  try {
    const userId = req.user.user_id;
    const targetUserId = parseInt(req.params.targetUserId, 10);
    console.log(`[DEBUG] Attempting to delete conversation between ${userId} and ${targetUserId}`);
    
    if (!targetUserId) {
      console.error('[ERROR] targetUserId is missing or invalid');
      return fail(res, '参数错误');
    }

    await connection.beginTransaction();

    // 1) 标记当前用户侧为已删除
    const [updateResult] = await connection.query(
      `UPDATE message_info
       SET sender_deleted = CASE WHEN send_user_id = ? THEN 1 ELSE sender_deleted END,
           receiver_deleted = CASE WHEN receive_user_id = ? THEN 1 ELSE receiver_deleted END
       WHERE ((send_user_id = ? AND receive_user_id = ?) OR (send_user_id = ? AND receive_user_id = ?))` ,
      [userId, userId, userId, targetUserId, targetUserId, userId]
    );
    console.log(`[DEBUG] Update result: ${updateResult.affectedRows} rows marked as deleted`);

    // 2) 双方都删则物理删除
    const [deleteResult] = await connection.query(
      `DELETE FROM message_info
       WHERE ((send_user_id = ? AND receive_user_id = ?) OR (send_user_id = ? AND receive_user_id = ?))
       AND sender_deleted = 1 AND receiver_deleted = 1`,
      [userId, targetUserId, targetUserId, userId]
    );
    console.log(`[DEBUG] Delete result: ${deleteResult.affectedRows} rows physically deleted`);

    await connection.commit();
    return success(res, null, '已删除会话');
  } catch (err) {
    if (connection) await connection.rollback();
    console.error('[ERROR] deleteConversation exception:', err);
    return fail(res, err.message || '删除失败');
  } finally {
    if (connection) connection.release();
  }
}

/**
 * 批量标记会话已读
 * PUT /api/message/conversation/:targetUserId/read
 */
async function markConversationRead(req, res) {
  try {
    const userId = req.user.user_id;
    const targetUserId = parseInt(req.params.targetUserId, 10);
    if (!targetUserId) return fail(res, '参数错误');

    await db.query(
      `UPDATE message_info 
       SET is_read = 1 
       WHERE receive_user_id = ? AND send_user_id = ? AND is_read = 0`,
      [userId, targetUserId]
    );
    return success(res, null, '已读');
  } catch (err) {
    console.error('[ERROR] markConversationRead失败:', err);
    return fail(res, '操作失败');
  }
}

module.exports = { send, list, markRead, unreadCount, deleteConversation, markConversationRead };
