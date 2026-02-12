const db = require('../config/db');
const { success, fail } = require('../utils/response');
const { findOrCreateBook } = require('./bookController');

/**
 * 书籍市场列表
 */
async function list(req, res) {
  try {
    const {
      keyword,
      category,
      bookCondition,
      sort = 'create_time',
      minPrice,
      maxPrice,
      page = 1,
      pageSize = 10,
    } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(pageSize, 10)));
    const limit = Math.min(50, Math.max(1, parseInt(pageSize, 10)));

    let where = ['bp.status = 0', '(u.status = 0 OR u.status IS NULL)', 'bp.publish_type = 0'];
    const params = [];

    if (keyword) {
      where.push('(bb.book_name LIKE ? OR bb.isbn LIKE ? OR bb.author LIKE ?)');
      const k = `%${keyword}%`;
      params.push(k, k, k);
    }
    if (category) {
      where.push('bb.book_category = ?');
      params.push(category);
    }
    if (bookCondition !== undefined && bookCondition !== '') {
      where.push('bp.book_condition = ?');
      params.push(parseInt(bookCondition, 10));
    }
    if (minPrice !== undefined && minPrice !== '') {
      where.push('bp.price >= ?');
      params.push(parseFloat(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      where.push('bp.price <= ?');
      params.push(parseFloat(maxPrice));
    }

    const whereStr = where.join(' AND ');
    
    // 自动补全封面工具函数
    const wrapImages = (list) => list.map(b => {
      if (!b.image_url && b.isbn) {
        // 基于 ISBN 自动匹配 OpenLibrary 封面 (L-大图, M-中图)
        b.image_url = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(b.isbn)}-M.jpg`;
      }
      return b;
    });

    // 尝试查询，包含 image_url（如果不存在该列则回退）
    let listSql;
    try {
      listSql = `SELECT bp.publish_id, bp.user_id, bp.book_id, bp.publish_type, bp.book_condition, bp.price,
        bp.image_url, bp.location, bp.longitude, bp.latitude, bp.description, bp.status, bp.create_time,
        bb.book_name, bb.isbn, bb.book_category, bb.author, bb.publisher,
        u.nickname AS publisher_nickname
        FROM book_publish bp
        JOIN book_base bb ON bp.book_id = bb.book_id
        JOIN sys_user u ON bp.user_id = u.user_id
        WHERE ${whereStr}
        ORDER BY bp.create_time DESC
        LIMIT ? OFFSET ?`;
      const [rows] = await db.query(listSql, [...params, limit, offset]);
      const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM book_publish bp JOIN book_base bb ON bp.book_id = bb.book_id JOIN sys_user u ON bp.user_id = u.user_id WHERE ${whereStr}`, params);
      return success(res, { list: wrapImages(rows), total, page: parseInt(page, 10), pageSize: limit });
    } catch (e) {
      // 兼容没有 image_url 列的情况
      listSql = `SELECT bp.publish_id, bp.user_id, bp.book_id, bp.publish_type, bp.book_condition, bp.price,
        bp.location, bp.longitude, bp.latitude, bp.description, bp.status, bp.create_time,
        bb.book_name, bb.isbn, bb.book_category, bb.author, bb.publisher,
        u.nickname AS publisher_nickname
        FROM book_publish bp
        JOIN book_base bb ON bp.book_id = bb.book_id
        JOIN sys_user u ON bp.user_id = u.user_id
        WHERE ${whereStr}
        ORDER BY bp.create_time DESC
        LIMIT ? OFFSET ?`;
      const [rows] = await db.query(listSql, [...params, limit, offset]);
      const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM book_publish bp JOIN book_base bb ON bp.book_id = bb.book_id JOIN sys_user u ON bp.user_id = u.user_id WHERE ${whereStr}`, params);
      return success(res, { list: wrapImages(rows), total, page: parseInt(page, 10), pageSize: limit });
    }
  } catch (err) {
    console.error('[ERROR] 获取列表失败:', err);
    return fail(res, '查询失败');
  }
}

/**
 * 发布书籍
 */
async function create(req, res) {
  try {
    const userId = req.user.user_id;
    console.log('[DEBUG] 收到发布请求体:', req.body);

    const {
      book_name,
      book_category,
      isbn,
      author,
      publisher,
      publish_type,
      book_condition,
      price,
      image_url,
      location,
      longitude,
      latitude,
      description,
    } = req.body;

    // 参数强校验，解决 400 报错
    if (!book_name || !book_category) return res.status(400).json({ code: 400, message: '书名和类别必填' });
    if (publish_type === undefined) return res.status(400).json({ code: 400, message: '请选择发布类型（出售/求购）' });
    if (book_condition === undefined) return res.status(400).json({ code: 400, message: '请选择书籍成色' });
    if (!price && price !== 0) return res.status(400).json({ code: 400, message: '请输入价格' });

    const bookId = await findOrCreateBook({
      isbn: isbn || null,
      book_name: String(book_name).trim(),
      book_category: String(book_category).trim(),
      author: author || null,
      publisher: publisher || null,
    });

    // 尝试插入数据
    try {
      const [r] = await db.query(
        `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, image_url, location, longitude, latitude, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          userId,
          bookId,
          parseInt(publish_type, 10),
          parseInt(book_condition, 10),
          parseFloat(price),
          image_url || null,
          location || null,
          longitude != null ? parseFloat(longitude) : null,
          latitude != null ? parseFloat(latitude) : null,
          description || null,
        ]
      );

      // 自动加入书架「未出售」类型 (shelf_type: 3)
      await db.query(
        'INSERT INTO user_bookshelf (user_id, publish_id, shelf_type, tag_color, tag_text) VALUES (?, ?, ?, ?, ?)',
        [userId, r.insertId, 3, '#FF9800', '未出售']
      );

      return success(res, { publish_id: r.insertId }, '发布成功');
    } catch (sqlErr) {
      if (sqlErr.message.includes('Unknown column \'image_url\'')) {
        // 如果数据库还没加 image_url 列，则回退到不带此列的插入
        const [r] = await db.query(
          `INSERT INTO book_publish (user_id, book_id, publish_type, book_condition, price, location, longitude, latitude, description, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            userId,
            bookId,
            parseInt(publish_type, 10),
            parseInt(book_condition, 10),
            parseFloat(price),
            location || null,
            longitude != null ? parseFloat(longitude) : null,
            latitude != null ? parseFloat(latitude) : null,
            description || null,
          ]
        );

        // 自动加入书架「未出售」类型 (shelf_type: 3)
        await db.query(
          'INSERT INTO user_bookshelf (user_id, publish_id, shelf_type, tag_color, tag_text) VALUES (?, ?, ?, ?, ?)',
          [userId, r.insertId, 3, '#FF9800', '未出售']
        );

        return success(res, { publish_id: r.insertId }, '发布成功（未存储图片，请补全数据库字段）');
      }
      throw sqlErr;
    }
  } catch (err) {
    console.error('[ERROR] 发布书籍失败:', err);
    return fail(res, err.message || '发布失败');
  }
}

async function getById(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT bp.*, bb.book_name, bb.isbn, bb.book_category, bb.author, bb.publisher,
       u.nickname AS publisher_nickname, u.user_id AS publisher_user_id
       FROM book_publish bp
       JOIN book_base bb ON bp.book_id = bb.book_id
       JOIN sys_user u ON bp.user_id = u.user_id
       WHERE bp.publish_id = ?`,
      [req.params.publishId]
    );
    if (rows.length === 0) return fail(res, '发布信息不存在');
    return success(res, rows[0]);
  } catch (err) {
    return fail(res, err.message);
  }
}

async function update(req, res) {
  try {
    const userId = req.user.user_id;
    const publishId = req.params.publishId;
    const [pub] = await db.query('SELECT user_id FROM book_publish WHERE publish_id = ?', [publishId]);
    if (pub.length === 0) return fail(res, '发布信息不存在');
    if (pub[0].user_id !== userId) return fail(res, '无权修改');

    const { book_condition, price, image_url, location, longitude, latitude, description, status } = req.body;
    const updates = [];
    const params = [];
    if (book_condition !== undefined) { updates.push('book_condition = ?'); params.push(book_condition); }
    if (price !== undefined) { updates.push('price = ?'); params.push(price); }
    if (image_url !== undefined) { updates.push('image_url = ?'); params.push(image_url); }
    if (location !== undefined) { updates.push('location = ?'); params.push(location); }
    if (longitude !== undefined) { updates.push('longitude = ?'); params.push(longitude); }
    if (latitude !== undefined) { updates.push('latitude = ?'); params.push(latitude); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }
    
    if (updates.length > 0) {
      params.push(publishId);
      await db.query(`UPDATE book_publish SET ${updates.join(', ')} WHERE publish_id = ?`, params);
    }
    return success(res, null, '更新成功');
  } catch (err) {
    return fail(res, err.message);
  }
}

async function remove(req, res) {
  const connection = await db.getConnection();
  try {
    const userId = req.user.user_id;
    const publishId = req.params.publishId;

    await connection.beginTransaction();

    // 1. 验证所有权
    const [pub] = await connection.query(
      'SELECT publish_id FROM book_publish WHERE publish_id = ? AND user_id = ?',
      [publishId, userId]
    );
    if (pub.length === 0) {
      await connection.rollback();
      return fail(res, '发布信息不存在或无权操作');
    }

    // 2. 物理删除书架关联记录
    await connection.query('DELETE FROM user_bookshelf WHERE publish_id = ?', [publishId]);

    // 3. 物理删除发布记录
    await connection.query('DELETE FROM book_publish WHERE publish_id = ?', [publishId]);

    await connection.commit();
    return success(res, null, '已彻底删除');
  } catch (err) {
    await connection.rollback();
    console.error('[ERROR] 删除发布失败:', err);
    return fail(res, err.message || '删除失败');
  } finally {
    connection.release();
  }
}

/**
 * 获取“我的发布”列表
 */
async function myList(req, res) {
  try {
    const userId = req.user.user_id;
    const [rows] = await db.query(
      `SELECT bp.publish_id, bp.publish_type, bp.book_condition, bp.price, bp.status, bp.create_time, bp.image_url,
       bb.book_name, bb.book_category, bb.author
       FROM book_publish bp
       LEFT JOIN book_base bb ON bp.book_id = bb.book_id
       WHERE bp.user_id = ?
       ORDER BY bp.create_time DESC`,
      [userId]
    );
    return success(res, { list: rows });
  } catch (err) {
    console.error('[ERROR] 获取我的发布失败:', err);
    return fail(res, '查询失败');
  }
}

async function mapMarkers(req, res) {
  try {
    const { minLng, maxLng, minLat, maxLat, publishType, category } = req.query;
    let where = 'bp.status = 0 AND bp.publish_type = 0 AND bp.longitude IS NOT NULL AND bp.latitude IS NOT NULL';
    const params = [];
    if (minLng && maxLng && minLat && maxLat) {
      where += ' AND bp.longitude BETWEEN ? AND ? AND bp.latitude BETWEEN ? AND ?';
      params.push(minLng, maxLng, minLat, maxLat);
    }
    if (publishType !== undefined && publishType !== '') {
      where += ' AND bp.publish_type = ?';
      params.push(publishType);
    }
    if (category) {
      where += ' AND bb.book_category = ?';
      params.push(category);
    }
    
    // 同样尝试带 image_url 
    let rows;
    try {
      [rows] = await db.query(
        `SELECT bp.*, bb.book_name, bb.book_category, u.nickname AS publisher_nickname
         FROM book_publish bp
         JOIN book_base bb ON bp.book_id = bb.book_id
         JOIN sys_user u ON bp.user_id = u.user_id
         WHERE ${where}`,
        params
      );
    } catch (e) {
      [rows] = await db.query(
        `SELECT bp.publish_id, bp.user_id, bp.publish_type, bp.book_condition, bp.price, bp.location, bp.longitude, bp.latitude,
         bb.book_name, bb.book_category, u.nickname AS publisher_nickname
         FROM book_publish bp
         JOIN book_base bb ON bp.book_id = bb.book_id
         JOIN sys_user u ON bp.user_id = u.user_id
         WHERE ${where}`,
        params
      );
    }
    return success(res, { markers: rows });
  } catch (err) {
    return fail(res, err.message);
  }
}

module.exports = { list, myList, create, getById, update, remove, mapMarkers };
