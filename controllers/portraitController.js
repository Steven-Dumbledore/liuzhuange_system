const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 获取当前用户画像
 * GET /api/portrait
 */
async function getPortrait(req, res) {
  try {
    const userId = req.user.user_id;
    const [rows] = await db.query(
      'SELECT * FROM user_portrait WHERE user_id = ?',
      [userId]
    );
    return success(res, rows[0] || null);
  } catch (err) {
    console.error('获取画像失败', err);
    return fail(res, '获取画像失败');
  }
}

/**
 * 保存/更新用户画像（偏好录入）
 * POST /api/portrait
 */
async function savePortrait(req, res) {
  try {
    const userId = req.user.user_id;
    const { gender, age, education, profession, major, interest_book_types } = req.body;

    await db.query(
      `INSERT INTO user_portrait (user_id, gender, age, education, profession, major, interest_book_types)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
       gender = VALUES(gender), 
       age = VALUES(age), 
       education = VALUES(education), 
       profession = VALUES(profession), 
       major = VALUES(major), 
       interest_book_types = VALUES(interest_book_types)`,
      [userId, gender || 0, age || null, education || null, profession || null, major || null, interest_book_types || null]
    );

    return success(res, null, '画像保存成功');
  } catch (err) {
    console.error('保存画像失败', err);
    return fail(res, '保存画像失败');
  }
}

module.exports = { getPortrait, savePortrait };
