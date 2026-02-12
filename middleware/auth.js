const jwt = require('jsonwebtoken');
const { failAuth } = require('../utils/response');

/**
 * 验证 JWT，将 user 信息挂到 req.user
 */
function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
  if (!token) {
    return failAuth(res);
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'liuzhuange_secret');
    req.user = decoded;
    next();
  } catch (e) {
    return failAuth(res, '登录已过期，请重新登录');
  }
}

/**
 * 可选登录：有 token 则解析并设置 req.user，无则 req.user 为 undefined
 */
function optionalAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
  if (!token) return next();
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'liuzhuange_secret');
    next();
  } catch (e) {
    next();
  }
}

/**
 * 仅管理员可访问
 */
function adminOnly(req, res, next) {
  if (req.user.user_type !== 1) {
    return res.status(403).json({ code: 403, message: '无管理员权限', data: null });
  }
  next();
}

module.exports = { auth, optionalAuth, adminOnly };
