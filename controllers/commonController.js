const multer = require('multer');
const path = require('path');
const { success, fail } = require('../utils/response');

// 配置存储引擎
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    // 生成：时间戳 + 随机数 + 原始后缀
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// 文件过滤器：仅允许图片
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('仅允许上传图片文件'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 限制 5MB
}).single('file');

/**
 * 通用单图上传
 * POST /api/common/upload
 */
function uploadImage(req, res) {
  upload(req, res, (err) => {
    if (err) {
      return fail(res, err.message || '图片上传失败');
    }
    if (!req.file) {
      return fail(res, '请选择要上传的文件');
    }
    // 返回可访问的 URL 路径
    const url = `/uploads/${req.file.filename}`;
    return success(res, { url }, '上传成功');
  });
}

module.exports = { uploadImage };
