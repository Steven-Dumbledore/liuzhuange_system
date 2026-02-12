const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 根据 ISBN 或书名查找或创建书籍基础信息，返回 book_id
 */
async function findOrCreateBook({ isbn, book_name, book_category, author, publisher }) {
  if (isbn) {
    const [byIsbn] = await db.query('SELECT book_id FROM book_base WHERE isbn = ?', [isbn]);
    if (byIsbn.length > 0) return byIsbn[0].book_id;
  }
  const [r] = await db.query(
    'INSERT INTO book_base (isbn, book_name, book_category, author, publisher) VALUES (?, ?, ?, ?, ?)',
    [isbn || null, book_name, book_category, author || null, publisher || null]
  );
  return r.insertId;
}

/**
 * 获取书籍基础信息
 * GET /api/books/:bookId
 */
async function getBookById(req, res) {
  try {
    const [rows] = await db.query(
      'SELECT * FROM book_base WHERE book_id = ?',
      [req.params.bookId]
    );
    if (rows.length === 0) return fail(res, '书籍不存在');
    return success(res, rows[0]);
  } catch (err) {
    console.error(err);
    return fail(res, err.message || '获取失败');
  }
}

module.exports = { findOrCreateBook, getBookById };
