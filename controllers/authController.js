const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 严格的 SHA1 加密函数
 */
function sha1(str) {
  if (!str) return '';
  return crypto.createHash('sha1').update(String(str).trim()).digest('hex');
}

/**
 * 用户注册
 */
async function register(req, res) {
  try {
    let { username, password, nickname, phone, email } = req.body;
    if (!username || !password || !nickname) {
      return fail(res, '账户、密码、昵称必填');
    }

    username = String(username).trim();
    password = String(password).trim();

    const [exists] = await db.query('SELECT user_id FROM sys_user WHERE username = ?', [username]);
    if (exists.length > 0) return fail(res, '该账户已被注册');

    const enPass = sha1(password);
    await db.query(
      'INSERT INTO sys_user (username, password, nickname, phone, email, user_type, status) VALUES (?, ?, ?, ?, ?, 0, 0)',
      [username, enPass, nickname, phone || null, email || null]
    );

    return success(res, null, '注册成功');
  } catch (err) {
    console.error('[ERROR] 注册崩溃:', err);
    return fail(res, '注册失败: ' + err.message);
  }
}

/**
 * 用户登录
 */
async function login(req, res) {
  try {
    let { username, password } = req.body;
    if (!username || !password) return fail(res, '账户和密码必填');

    username = String(username).trim();
    const enPass = sha1(password);

    console.log(`[DEBUG] 登录尝试 - 账户名: ${username}`);

    const [userRows] = await db.query(
      'SELECT user_id, username, nickname, phone, email, user_type, status FROM sys_user WHERE username = ? AND password = ?',
      [username, enPass]
    );

    if (userRows.length === 0) {
      return fail(res, '账户或密码错误');
    }

    const user = userRows[0];
    if (user.status === 1) return fail(res, '账号已被封禁');

    let portrait = {};
    try {
      const [pRows] = await db.query('SELECT gender, age, profession FROM user_portrait WHERE user_id = ?', [user.user_id]);
      if (pRows.length > 0) portrait = pRows[0];
    } catch (e) {
      console.warn(`[WARN] 获取画像失败: ${e.message}`);
    }

    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, user_type: user.user_type },
      process.env.JWT_SECRET || 'liuzhuange_secret',
      { expiresIn: '7d' }
    );

    return success(res, {
      token,
      ...user,
      ...portrait,
      username: username
    }, '登录成功');
  } catch (err) {
    console.error('[ERROR] 登录崩溃:', err);
    return fail(res, '登录失败: ' + err.message);
  }
}

/**
 * 修改个人资料
 */
async function updateProfile(req, res) {
  const connection = await db.getConnection();
  try {
    const userId = req.user.user_id;
    const { 
      nickname, phone, email, 
      oldPassword, newPassword, confirmPassword,
      gender, age, profession 
    } = req.body;

    await connection.beginTransaction();

    const updates = [];
    const params = [];
    if (nickname) { updates.push('nickname = ?'); params.push(nickname); }
    if (phone) { updates.push('phone = ?'); params.push(phone); }
    if (email) { updates.push('email = ?'); params.push(email); }

    if (oldPassword || newPassword || confirmPassword) {
      if (!oldPassword || !newPassword || !confirmPassword) {
        throw new Error('修改密码需填写完整信息');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('两次输入的新密码不一致');
      }
      const [user] = await connection.query('SELECT password FROM sys_user WHERE user_id = ?', [userId]);
      if (sha1(oldPassword) !== user[0].password) {
        throw new Error('原密码输入错误');
      }
      updates.push('password = ?');
      params.push(sha1(newPassword));
    }
    
    if (updates.length > 0) {
      params.push(userId);
      await connection.query(`UPDATE sys_user SET ${updates.join(', ')} WHERE user_id = ?`, params);
    }

    try {
      await connection.query(
        `INSERT INTO user_portrait (user_id, gender, age, profession)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE gender=VALUES(gender), age=VALUES(age), profession=VALUES(profession)`,
        [userId, gender || 0, age || null, profession || null]
      );
    } catch (e) {}

    await connection.commit();
    return success(res, null, '资料更新成功');
  } catch (err) {
    await connection.rollback();
    return fail(res, err.message || '更新失败');
  } finally {
    connection.release();
  }
}

async function profile(req, res) {
  try {
    const [rows] = await db.query(
      'SELECT user_id, username, nickname, phone, email, user_type, status FROM sys_user WHERE user_id = ?',
      [req.user.user_id]
    );
    if (rows.length === 0) return fail(res, '用户不存在');
    const user = rows[0];
    let portrait = {};
    try {
      const [pRows] = await db.query('SELECT * FROM user_portrait WHERE user_id = ?', [user.user_id]);
      if (pRows.length > 0) portrait = pRows[0];
    } catch (e) {}
    return success(res, { ...user, ...portrait });
  } catch (err) {
    return fail(res, err.message);
  }
}

module.exports = { register, login, profile, updateProfile };
