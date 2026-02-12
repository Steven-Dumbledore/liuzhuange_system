# 系统测试指南

## 前置条件

1. **MySQL 数据库已启动**
   - 端口：3306（或你配置的端口）
   - 数据库：`liuzhuange`
   - 8 张表已创建

2. **后端依赖已安装**
   ```bash
   cd d:\liuzhuange_system
   npm install
   ```

3. **前端依赖已安装**（可选，用于前端测试）
   ```bash
   cd d:\liuzhuange_system\frontend
   npm install
   ```

---

## 测试步骤

### 1. 启动后端服务

在项目根目录执行：

```bash
npm start
```

看到以下输出表示启动成功：
```
流转阁后端服务已启动: http://localhost:3001
```

如果看到数据库警告（如 `数据库未连接或管理员初始化跳过`），说明 MySQL 未启动或连接配置有误，请检查：
- MySQL 是否启动
- `.env` 中的 `DB_PORT`、`DB_USER`、`DB_PASSWORD` 是否正确

---

### 2. 运行自动化测试脚本

在**另一个终端**窗口（保持后端运行），执行：

```bash
cd d:\liuzhuange_system
node test-system.js
```

测试脚本会依次检查：
- ✓ 健康检查接口
- ✓ 用户注册接口
- ✓ 用户登录接口
- ✓ 获取用户信息接口（需登录）
- ✓ 书籍市场列表接口（公开）
- ✓ 减碳看板接口（公开）

---

### 3. 手动测试（Postman 或浏览器）

#### 3.1 健康检查

**GET** `http://localhost:3001/health`

预期返回：
```json
{
  "ok": true,
  "message": "流转阁后端服务运行中"
}
```

#### 3.2 用户注册

**POST** `http://localhost:3001/api/auth/register`

Body (JSON):
```json
{
  "username": "testuser",
  "password": "123456",
  "nickname": "测试用户"
}
```

预期返回：
```json
{
  "code": 0,
  "message": "注册成功",
  "data": null
}
```

#### 3.3 用户登录

**POST** `http://localhost:3001/api/auth/login`

Body (JSON):
```json
{
  "username": "testuser",
  "password": "123456"
}
```

预期返回：
```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGc...",
    "user_id": 1,
    "username": "testuser",
    "nickname": "测试用户",
    "user_type": 0
  }
}
```

**重要**：复制返回的 `token`，后续需要登录的接口在 Header 中添加：
```
Authorization: Bearer <token>
```

#### 3.4 获取用户信息（需登录）

**GET** `http://localhost:3001/api/auth/profile`

Headers:
```
Authorization: Bearer <token>
```

#### 3.5 书籍市场列表（公开）

**GET** `http://localhost:3001/api/publish/list?page=1&pageSize=10`

#### 3.6 减碳看板（公开）

**GET** `http://localhost:3001/api/carbon/stats`

---

### 4. 前端测试（可选）

如果前端依赖已安装，启动前端：

```bash
cd d:\liuzhuange_system\frontend
npm run dev
```

浏览器访问：**http://localhost:5173**

测试流程：
1. 访问首页，应看到「流转阁」标题和导航栏
2. 点击「登录」，进入登录页
3. 使用已注册的账号登录
4. 登录成功后，导航栏应显示「发布书籍」「我的书架」「消息中心」「订单信息」等入口
5. 点击「登出」，应返回未登录状态

---

## 常见问题

### 后端无法启动

- **端口被占用**：检查 3001 端口是否被占用，或修改 `.env` 中的 `PORT`
- **数据库连接失败**：检查 MySQL 是否启动，`.env` 配置是否正确

### 注册/登录失败

- **ECONNREFUSED**：数据库未启动或端口错误
- **用户名已存在**：换一个用户名
- **密码错误**：检查密码是否正确

### 前端无法连接后端

- 检查 `frontend/vite.config.js` 中的代理地址是否为 `http://localhost:3001`
- 确认后端服务已启动

---

## 测试清单

- [ ] 后端服务启动成功
- [ ] 健康检查接口正常
- [ ] 用户注册功能正常
- [ ] 用户登录功能正常
- [ ] 获取用户信息功能正常（需登录）
- [ ] 书籍市场列表接口正常（公开）
- [ ] 减碳看板接口正常（公开）
- [ ] 前端页面可以访问
- [ ] 前端登录功能正常
- [ ] 前端路由跳转正常

完成以上测试后，系统基本功能已确认可用。
