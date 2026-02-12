/**
 * 统一响应格式
 */
function success(res, data = null, message = '成功') {
  return res.json({ code: 0, message, data });
}

function fail(res, message = '失败', code = 1) {
  return res.status(400).json({ code, message, data: null });
}

function failAuth(res, message = '未登录或登录已过期') {
  return res.status(401).json({ code: 401, message, data: null });
}

module.exports = { success, fail, failAuth };
