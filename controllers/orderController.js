const db = require('../config/db');
const { success, fail } = require('../utils/response');
const { generateOrderNo } = require('../utils/orderNo');

/**
 * 创建订单（购买）
 * POST /api/order
 * body: publish_id
 */
async function create(req, res) {
  const connection = await db.getConnection();
  try {
    const userId = req.user.user_id;
    const { publish_id } = req.body;
    if (!publish_id) return fail(res, '请选择要购买的书籍');

    await connection.beginTransaction();
    const [pub] = await connection.query(
      'SELECT publish_id, user_id AS seller_id, price, status FROM book_publish WHERE publish_id = ?',
      [publish_id]
    );
    if (pub.length === 0) {
      await connection.rollback();
      return fail(res, '发布信息不存在');
    }
    if (pub[0].status !== 0) {
      await connection.rollback();
      return fail(res, '该书籍已成交或已下架');
    }
    if (pub[0].seller_id === userId) {
      await connection.rollback();
      return fail(res, '不能购买自己发布的书籍');
    }

    const orderNo = generateOrderNo();
    await connection.query(
      `INSERT INTO order_info (order_no, buyer_id, seller_id, publish_id, order_amount, order_status)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [orderNo, userId, pub[0].seller_id, publish_id, pub[0].price]
    );
    const [insertRows] = await connection.query('SELECT LAST_INSERT_ID() AS order_id');
    const order_id = insertRows[0].order_id;
    // 下单不应改变书籍在市场的可见状态；避免“刚下单/未付款就从市场消失”
    // 书籍状态在付款成功后再锁定/变更
    
    await connection.commit();

    // 异步更新减碳统计与轨迹（不阻塞响应）
    updateCarbonAndTrack(order_id, pub[0].seller_id, userId, publish_id, pub[0].price).catch(console.error);

    return success(res, { order_id, order_no: orderNo }, '下单成功，请付款');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return fail(res, err.message || '下单失败');
  } finally {
    connection.release();
  }
}

/**
 * 付款（简化：将订单状态改为待发货）
 * POST /api/order/:orderId/pay
 */
async function pay(req, res) {
  try {
    const userId = req.user.user_id;
    const orderId = req.params.orderId;
    const [ord] = await db.query('SELECT order_id, buyer_id, order_status FROM order_info WHERE order_id = ?', [orderId]);
    if (ord.length === 0) return fail(res, '订单不存在');
    if (ord[0].buyer_id !== userId) return fail(res, '无权操作');
    if (ord[0].order_status !== 0) return fail(res, '订单状态不允许付款');
    await db.query('UPDATE order_info SET order_status = 1, pay_time = NOW() WHERE order_id = ?', [orderId]);
    // 付款成功后，将书籍状态改为已成交/锁定 (status = 1)
    const [[ordInfo]] = await db.query('SELECT publish_id FROM order_info WHERE order_id = ?', [orderId]);
    if (ordInfo) {
      await db.query('UPDATE book_publish SET status = 1 WHERE publish_id = ?', [ordInfo.publish_id]);
    }
    return success(res, null, '付款成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 发货（卖家）
 * POST /api/order/:orderId/deliver
 */
async function deliver(req, res) {
  try {
    const userId = req.user.user_id;
    const orderId = req.params.orderId;
    const [ord] = await db.query('SELECT order_id, seller_id, order_status FROM order_info WHERE order_id = ?', [orderId]);
    if (ord.length === 0) return fail(res, '订单不存在');
    if (ord[0].seller_id !== userId) return fail(res, '无权操作');
    if (ord[0].order_status !== 1) return fail(res, '订单状态不允许发货');
    await db.query('UPDATE order_info SET order_status = 2, delivery_time = NOW() WHERE order_id = ?', [orderId]);
    return success(res, null, '发货成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 确认收货（买家）
 * POST /api/order/:orderId/receive
 */
async function receive(req, res) {
  try {
    const userId = req.user.user_id;
    const orderId = req.params.orderId;
    const [ord] = await db.query('SELECT order_id, buyer_id, order_status FROM order_info WHERE order_id = ?', [orderId]);
    if (ord.length === 0) return fail(res, '订单不存在');
    if (ord[0].buyer_id !== userId) return fail(res, '无权操作');
    if (ord[0].order_status !== 2) return fail(res, '请先等待卖家发货');
    await db.query('UPDATE order_info SET order_status = 3, receive_time = NOW() WHERE order_id = ?', [orderId]);
    return success(res, null, '确认收货成功');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 取消订单
 * POST /api/order/:orderId/cancel
 */
async function cancel(req, res) {
  try {
    const userId = req.user.user_id;
    const orderId = req.params.orderId;
    const [ord] = await db.query(
      'SELECT order_id, buyer_id, seller_id, order_status, publish_id FROM order_info WHERE order_id = ?',
      [orderId]
    );
    if (ord.length === 0) return fail(res, '订单不存在');
    if (ord[0].buyer_id !== userId && ord[0].seller_id !== userId) return fail(res, '无权操作');
    if (ord[0].order_status !== 0 && ord[0].order_status !== 1) return fail(res, '当前状态不可取消');
    await db.query('UPDATE order_info SET order_status = 4 WHERE order_id = ?', [orderId]);
    if (ord[0].order_status === 0) {
      await db.query('UPDATE book_publish SET status = 0 WHERE publish_id = ?', [ord[0].publish_id]);
    }
    return success(res, null, '已取消');
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '操作失败');
  }
}

/**
 * 订单列表（我买的 / 我卖的）
 * GET /api/order/list?role=buyer|seller&status=&page=1&pageSize=10
 */
async function list(req, res) {
  try {
    const userId = req.user.user_id;
    const { role = 'buyer', status, page = 1, pageSize = 10 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(50, Math.max(1, parseInt(pageSize, 10)));

    const isBuyer = role === 'buyer';
    const idCol = isBuyer ? 'buyer_id' : 'seller_id';
    let where = `o.${idCol} = ?`;
    const params = [userId];
    if (status !== undefined && status !== '') {
      where += ' AND o.order_status = ?';
      params.push(parseInt(status, 10));
    }

    const countSql = `SELECT COUNT(*) AS total FROM order_info o WHERE ${where}`;
    const [[{ total }]] = await db.query(countSql, params);

    const listSql = `SELECT o.order_id, o.order_no, o.order_amount, o.order_status, o.pay_time, o.delivery_time, o.receive_time, o.create_time,
      o.publish_id, bp.price, bp.book_condition, bb.book_name, bb.book_category,
      u.nickname AS counterpart_nickname, u.user_id AS counterpart_id
      FROM order_info o
      LEFT JOIN book_publish bp ON o.publish_id = bp.publish_id
      LEFT JOIN book_base bb ON bp.book_id = bb.book_id
      LEFT JOIN sys_user u ON u.user_id = (CASE WHEN o.buyer_id = ? THEN o.seller_id ELSE o.buyer_id END)
      WHERE ${where}
      ORDER BY o.create_time DESC
      LIMIT ? OFFSET ?`;
    
    console.log('[DEBUG] 订单查询 SQL:', listSql);
    console.log('[DEBUG] 查询参数:', [...params, userId, limit, offset]);
    
    const [rows] = await db.query(listSql, [...params, userId, limit, offset]);
    console.log('[DEBUG] 查询到的订单行数:', rows.length);

    return success(res, { list: rows, total, page: parseInt(page, 10), pageSize: limit });
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '查询失败');
  }
}

/**
 * 订单详情
 * GET /api/order/:orderId
 */
async function getById(req, res) {
  try {
    const userId = req.user.user_id;
    const orderId = req.params.orderId;
    const [rows] = await db.query(
      `SELECT o.*, bp.price, bp.location, bp.longitude, bp.latitude,
       bb.book_name, bb.isbn, bb.book_category, bb.author,
       buyer.nickname AS buyer_nickname, seller.nickname AS seller_nickname
       FROM order_info o
       JOIN book_publish bp ON o.publish_id = bp.publish_id
       JOIN book_base bb ON bp.book_id = bb.book_id
       JOIN sys_user buyer ON o.buyer_id = buyer.user_id
       JOIN sys_user seller ON o.seller_id = seller.user_id
       WHERE o.order_id = ?`,
      [orderId]
    );
    if (rows.length === 0) return fail(res, '订单不存在');
    const order = rows[0];
    if (order.buyer_id !== userId && order.seller_id !== userId) return fail(res, '无权查看');
    return success(res, order);
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '获取失败');
  }
}

async function updateCarbonAndTrack(orderId, sellerId, buyerId, publishId, amount) {
  const db = require('../config/db');
  const [[seller]] = await db.query(
    'SELECT longitude, latitude, location FROM book_publish WHERE publish_id = ?',
    [publishId]
  );
  const sellerLoc = seller?.location || '未知';
  const sLng = seller?.longitude ?? 0;
  const sLat = seller?.latitude ?? 0;
  const buyerLoc = '买家';
  const bLng = 0;
  const bLat = 0;
  await db.query(
    `INSERT INTO transaction_track (order_id, start_location, end_location, start_longitude, start_latitude, end_longitude, end_latitude, map_level)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [orderId, sellerLoc, buyerLoc, sLng, sLat, bLng, bLat]
  );
  const saveTrees = 1;
  const reduceCarbon = 5.5;
  const saveMoney = Number(amount) || 0;
  await db.query(
    'INSERT INTO carbon_stats (save_trees, reduce_carbon, save_money, total_books) VALUES (?, ?, ?, 1)',
    [saveTrees, reduceCarbon, saveMoney]
  );
}

module.exports = { create, pay, deliver, receive, cancel, list, getById };
