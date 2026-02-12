# 流转阁 - 二手书交易系统后端

流转阁是一个二手书交易系统的 Node.js 后端项目，提供用户注册登录、书籍发布与市场、书架、订单、消息、减碳数据看板、交易轨迹及管理员等功能接口。

---

## 一、项目说明

### 功能模块概览

| 模块     | 说明 |
|----------|------|
| 认证     | 注册、登录、获取当前用户信息 |
| 书籍与发布 | 书籍信息、市场列表、发布/更新/下架、地图点位 |
| 书架     | 收藏、求购、未出售、未收货等状态管理 |
| 订单     | 下单、付款、发货、确认收货、取消 |
| 消息     | 发送消息、消息列表、未读数量、标记已读 |
| 首页数据 | 减碳看板、交易轨迹飞线、猜你喜欢推荐 |
| 管理员   | 用户/发布管理、封禁、删除 |

### 技术栈与运行要求

- **Node.js**（建议 v16+）
- **MySQL**（端口 3308，数据库名 `liuzhuange`，需已建好 8 张表）
- **依赖**：express、mysql2、jsonwebtoken、bcryptjs、cors、dotenv

---

## 二、本地运行

### 1. 安装依赖

```bash
npm install
```

### 2. 环境配置

复制 `.env.example` 为 `.env`，按需修改（数据库端口 3308、库名 liuzhuange 等）：

```bash
# 数据库
DB_HOST=localhost
DB_PORT=3308
DB_USER=root
DB_PASSWORD=123456
DB_NAME=liuzhuange

# JWT
JWT_SECRET=liuzhuange_secret_key_2024
JWT_EXPIRE=7d

# 服务端口
PORT=3000
```

### 3. 启动服务

```bash
npm start
```

或开发时使用（修改代码自动重启）：

```bash
npm run dev
```

服务默认地址：**http://localhost:3000**。  
健康检查：浏览器或 Postman 访问 `GET http://localhost:3000/health`，应返回 `{ "ok": true, "message": "流转阁后端服务运行中" }`。

### 4. 管理员账号

首次成功连接数据库并启动服务时，会自动创建管理员账号（若不存在）：

- **用户名**：`admin`
- **密码**：`123456`

---

## 三、API 约定

- **基础 URL**：`http://localhost:3000`（若改过 `PORT` 请相应修改）。
- **成功响应**：`{ "code": 0, "message": "成功", "data": ... }`。
- **失败响应**：`{ "code": 1 或 4xx, "message": "错误信息", "data": null }`。
- **需要登录的接口**：在请求头中加 `Authorization: Bearer <登录返回的 token>`。

---

## 四、使用 Postman 测试接口的详细步骤

### 4.1 准备工作

1. 打开 **Postman**。
2. 建议新建一个 **Environment**（如命名为「流转阁本地」）：
   - 变量 `baseUrl`：`http://localhost:3000`
   - 变量 `token`：先留空，登录成功后把返回的 token 填进去，后续需登录的请求用 `{{token}}`。
3. 需要登录的请求在 **Headers** 里添加：
   - Key：`Authorization`
   - Value：`Bearer {{token}}`
4. 若用 **Body → raw → JSON**，请把 **Content-Type** 设为 `application/json`（Postman 选 JSON 时会自动设置）。

以下所有 URL 均以 `{{baseUrl}}` 为例，你也可直接写 `http://localhost:3000`。

---

### 4.2 健康检查（无需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/health` |
| Headers | 无 |
| Body | 无 |

**预期结果**：状态码 200，Body 为 `{ "ok": true, "message": "流转阁后端服务运行中" }`。

---

### 4.3 认证接口

#### 1）用户注册

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/auth/register` |
| Headers | 无（或保持默认） |
| Body | 选 **raw → JSON**，示例： |

```json
{
  "username": "testuser",
  "password": "123456",
  "nickname": "测试用户",
  "phone": "13800138000",
  "email": "test@example.com"
}
```

- **必填**：`username`、`password`、`nickname`  
- **可选**：`phone`、`email`

**预期结果**：`code: 0`，`message: "注册成功"`。可多注册几个账号便于后续测订单、消息等。

---

#### 2）用户登录（获取 token）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/auth/login` |
| Headers | 无 |
| Body | **raw → JSON**： |

```json
{
  "username": "testuser",
  "password": "123456"
}
```

**预期结果**：`code: 0`，`data` 中包含 `token`、`user_id`、`username`、`nickname`、`user_type`。

**重要**：复制返回的 `data.token`，在 Postman 的 Environment 里把 `token` 变量设为该值，后续需登录的请求都使用 `Authorization: Bearer {{token}}`。

---

#### 3）管理员登录（测管理员接口时用）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/auth/login` |
| Body | **raw → JSON**： |

```json
{
  "username": "admin",
  "password": "123456"
}
```

同样把返回的 `token` 写入 Environment 的 `token`，再测下面的管理员接口。

---

#### 4）获取当前用户信息（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/auth/profile` |
| Headers | `Authorization: Bearer {{token}}` |

**预期结果**：`code: 0`，`data` 为当前用户信息（不含密码）。

---

### 4.4 书籍与发布

#### 1）书籍市场列表（无需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/publish/list` |
| Params（Query） | 可选：`keyword`、`publishType`（0 出售 / 1 求购）、`bookCondition`（成色）、`sort`（如 `price_asc`、`price_desc`、`condition`、`distance`）、`minPrice`、`maxPrice`、`page`、`pageSize`。按距离排序时需传 `longitude`、`latitude`。 |

示例：  
`{{baseUrl}}/api/publish/list?page=1&pageSize=10`

**预期结果**：`code: 0`，`data` 含 `list`、`total`、`page`、`pageSize`。

---

#### 2）发布详情（无需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/publish/1`（将 `1` 换成实际 `publish_id`） |

**预期结果**：`code: 0`，`data` 为一条发布详情（含书籍信息、发布者昵称等）。

---

#### 3）发布书籍（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/publish` |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**，示例： |

```json
{
  "book_name": "Node.js 实战",
  "book_category": "科技",
  "publish_type": 0,
  "book_condition": 2,
  "price": 25.50,
  "isbn": "9787115xxxxxx",
  "author": "张三",
  "publisher": "某出版社",
  "location": "北京市朝阳区",
  "longitude": 116.4074,
  "latitude": 39.9042,
  "description": "九成新，无划线"
}
```

- **必填**：`book_name`、`book_category`、`publish_type`（0 出售 / 1 求购）、`book_condition`、`price`  
- **可选**：`isbn`、`author`、`publisher`、`location`、`longitude`、`latitude`、`description`

**预期结果**：`code: 0`，`data.publish_id` 为新发布 ID。记下该 ID 供后续「书架」「订单」测试使用。

---

#### 4）更新发布（需登录，且为发布者本人）

| 步骤 | 说明 |
|------|------|
| Method | `PUT` |
| URL | `{{baseUrl}}/api/publish/1`（替换为实际 `publish_id`） |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**，按需传要改的字段： |

```json
{
  "price": 20,
  "description": "已降价"
}
```

**预期结果**：`code: 0`，`message: "更新成功"`。

---

#### 5）下架发布（需登录，且为发布者本人）

| 步骤 | 说明 |
|------|------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/api/publish/1`（替换为实际 `publish_id`） |
| Headers | `Authorization: Bearer {{token}}` |

**预期结果**：`code: 0`，`message: "下架成功"`。

---

#### 6）地图点位（无需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/publish/map-markers` |
| Params | 可选：`mapLevel`、`province`、`city` |

**预期结果**：`code: 0`，`data.markers` 为带经纬度等信息的数组。

---

#### 7）书籍基础信息（无需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/books/1`（将 `1` 换成实际 `book_id`） |

**预期结果**：`code: 0`，`data` 为书籍基础信息。

---

### 4.5 书架

以下接口均需登录，且 Headers 加 `Authorization: Bearer {{token}}`。

#### 1）我的书架列表

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/bookshelf` |
| Params | 可选：`shelfType`（1 收藏 / 2 求购 / 3 未出售 / 4 未收货）、`page`、`pageSize` |

示例：`{{baseUrl}}/api/bookshelf?shelfType=1&page=1&pageSize=10`

**预期结果**：`code: 0`，`data` 含 `list`、`total`、`page`、`pageSize`。

---

#### 2）加入书架

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/bookshelf` |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**： |

```json
{
  "publish_id": 1,
  "shelf_type": 1,
  "tag_color": "#4CAF50",
  "tag_text": "收藏"
}
```

- **必填**：`publish_id`、`shelf_type`（1 收藏 / 2 求购 / 3 未出售 / 4 未收货）  
- **可选**：`tag_color`、`tag_text`（不填则用默认彩带）

**预期结果**：`code: 0`，`message: "已加入书架"`。返回后可记下 `shelf_id`（从「我的书架列表」里看）。

---

#### 3）更新书架项彩带

| 步骤 | 说明 |
|------|------|
| Method | `PUT` |
| URL | `{{baseUrl}}/api/bookshelf/1`（将 `1` 换成实际 `shelf_id`） |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**： |

```json
{
  "tag_color": "#2196F3",
  "tag_text": "想买"
}
```

**预期结果**：`code: 0`，`message: "更新成功"`。

---

#### 4）从书架移除

| 步骤 | 说明 |
|------|------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/api/bookshelf/1`（将 `1` 换成实际 `shelf_id`） |
| Headers | `Authorization: Bearer {{token}}` |

**预期结果**：`code: 0`，`message: "已移除"`。

---

### 4.6 订单

以下除「订单列表」「订单详情」外，均为写操作，需登录并设置 `Authorization: Bearer {{token}}`。

#### 1）订单列表（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/order/list` |
| Params | 可选：`role`（`buyer` / `seller`）、`status`（0–4）、`page`、`pageSize` |

示例：`{{baseUrl}}/api/order/list?role=buyer&page=1&pageSize=10`

**预期结果**：`code: 0`，`data` 含 `list`、`total`、`page`、`pageSize`。

---

#### 2）订单详情（需登录，且为买家或卖家）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/order/1`（将 `1` 换成实际 `order_id`） |
| Headers | `Authorization: Bearer {{token}}` |

**预期结果**：`code: 0`，`data` 为订单详情（含书籍、买卖家昵称等）。

---

#### 3）下单（需登录，买家）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/order` |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**： |

```json
{
  "publish_id": 1
}
```

（`publish_id` 需为他人发布的、状态为待交易的记录，且不能买自己的发布。）

**预期结果**：`code: 0`，`data` 含 `order_id`、`order_no`。记下 `order_id` 用于后续付款、发货、收货、取消。

---

#### 4）付款（买家）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/order/1/pay`（将 `1` 换成实际 `order_id`） |
| Headers | `Authorization: Bearer {{token}}` |
| Body | 无（或空 JSON `{}`） |

**预期结果**：`code: 0`，`message: "付款成功"`。订单状态变为「待发货」。

---

#### 5）发货（卖家）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/order/1/deliver`（将 `1` 换成实际 `order_id`） |
| Headers | `Authorization: Bearer {{token}}`（需为卖家账号的 token） |
| Body | 无 |

**预期结果**：`code: 0`，`message: "发货成功"`。订单状态变为「待收货」。

---

#### 6）确认收货（买家）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/order/1/receive`（将 `1` 换成实际 `order_id`） |
| Headers | `Authorization: Bearer {{token}}`（需为买家账号的 token） |
| Body | 无 |

**预期结果**：`code: 0`，`message: "确认收货成功"`。订单状态变为「已完成」。

---

#### 7）取消订单（买家或卖家）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/order/1/cancel`（将 `1` 换成实际 `order_id`） |
| Headers | `Authorization: Bearer {{token}}` |
| Body | 无 |

仅「待付款」「待发货」可取消。**预期结果**：`code: 0`，`message: "已取消"`。

---

### 4.7 消息

以下除「消息列表」「未读数量」外，均需在 Headers 加 `Authorization: Bearer {{token}}`。

#### 1）消息列表（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/message/list` |
| Params | 可选：`targetUserId`（与某人的会话）、`page`、`pageSize` |

示例：`{{baseUrl}}/api/message/list?page=1&pageSize=20`

**预期结果**：`code: 0`，`data` 含 `list`、`total`、`page`、`pageSize`。

---

#### 2）未读数量（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/message/unread-count` |
| Headers | `Authorization: Bearer {{token}}` |

**预期结果**：`code: 0`，`data.count` 为未读条数。

---

#### 3）发送消息（需登录）

| 步骤 | 说明 |
|------|------|
| Method | `POST` |
| URL | `{{baseUrl}}/api/message` |
| Headers | `Authorization: Bearer {{token}}` |
| Body | **raw → JSON**： |

```json
{
  "receive_user_id": 2,
  "msg_content": "这本书还在吗？",
  "order_id": null,
  "publish_id": 1
}
```

- **必填**：`receive_user_id`、`msg_content`  
- **可选**：`order_id`、`publish_id`

**预期结果**：`code: 0`，`message: "发送成功"`。

---

#### 4）标记已读（需登录，且为接收者）

| 步骤 | 说明 |
|------|------|
| Method | `PUT` |
| URL | `{{baseUrl}}/api/message/1/read`（将 `1` 换成实际 `msg_id`） |
| Headers | `Authorization: Bearer {{token}}` |
| Body | 无 |

**预期结果**：`code: 0`，`message: "已读"`。

---

### 4.8 首页数据（均可无需登录，推荐接口带 token 可做个性化）

#### 1）减碳看板

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/carbon/stats` |

**预期结果**：`code: 0`，`data` 含 `save_trees`、`reduce_carbon`、`save_money`、`total_books`。

---

#### 2）交易轨迹（飞线）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/track/list` |
| Params | 可选：`mapLevel`、`limit` |

示例：`{{baseUrl}}/api/track/list?limit=50`

**预期结果**：`code: 0`，`data.list` 为轨迹数组（含起终点经纬度等）。

---

#### 3）猜你喜欢

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/recommend` |
| Params | 可选：`limit`（如 10） |
| Headers | 可选：`Authorization: Bearer {{token}}`（带 token 时做个性化） |

**预期结果**：`code: 0`，`data.list` 为推荐书籍列表。

---

### 4.9 管理员接口

所有管理员接口都需要**先使用管理员账号登录**，将返回的 token 设为 Environment 中的 `token`，并加 Header：`Authorization: Bearer {{token}}`。

#### 1）用户列表

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/admin/users` |
| Params | 可选：`keyword`、`status`（0 正常 / 1 封禁）、`page`、`pageSize` |

**预期结果**：`code: 0`，`data` 含用户列表及分页信息。

---

#### 2）封禁/解封用户

| 步骤 | 说明 |
|------|------|
| Method | `PUT` |
| URL | `{{baseUrl}}/api/admin/users/2/status`（将 `2` 换成实际 `user_id`） |
| Headers | `Authorization: Bearer {{token}}`（管理员） |
| Body | **raw → JSON**： |

```json
{
  "status": 1
}
```

- `status`: 0 正常，1 封禁

**预期结果**：`code: 0`，`message: "操作成功"`。

---

#### 3）删除用户

| 步骤 | 说明 |
|------|------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/api/admin/users/2`（将 `2` 换成实际 `user_id`） |
| Headers | `Authorization: Bearer {{token}}`（管理员） |

**注意**：会级联删除该用户相关数据，慎用。**预期结果**：`code: 0`，`message: "已删除"`。

---

#### 4）发布列表（管理员）

| 步骤 | 说明 |
|------|------|
| Method | `GET` |
| URL | `{{baseUrl}}/api/admin/publish` |
| Params | 可选：`keyword`、`status`（0 待交易 / 1 已成交 / 2 已下架）、`page`、`pageSize` |

**预期结果**：`code: 0`，`data` 含发布列表及分页信息。

---

#### 5）删除发布（管理员）

| 步骤 | 说明 |
|------|------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/api/admin/publish/1`（将 `1` 换成实际 `publish_id`） |
| Headers | `Authorization: Bearer {{token}}`（管理员） |

**预期结果**：`code: 0`，`message: "已删除"`。

---

## 五、推荐 Postman 测试顺序

1. **健康检查** → 确认服务正常。  
2. **注册** → **登录** → 把返回的 token 写入 Environment。  
3. **获取当前用户信息** → 确认 token 有效。  
4. **发布书籍** → 记下 `publish_id`。  
5. **书籍市场列表 / 发布详情 / 地图点位 / 书籍基础信息** → 按需测。  
6. **加入书架** → **我的书架列表** → **更新彩带** → **移除书架**。  
7. 用**另一个账号**登录后**下单** → **付款**（买家）→ **发货**（卖家）→ **确认收货**（买家）；或测**取消订单**。  
8. **发送消息** → **消息列表** → **未读数量** → **标记已读**。  
9. **减碳看板**、**交易轨迹**、**猜你喜欢**。  
10. **管理员登录** → 换 token → **用户列表**、**封禁/解封**、**发布列表**、**删除发布**（慎用删除用户）。

按上述顺序在 Postman 中逐个请求，即可完成所有接口的联调与验证。更多接口字段说明可参考项目中的 **API.md**。
