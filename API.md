# 流转阁 后端 API 说明

基础 URL：`http://localhost:3000`（或配置的 PORT）

统一响应格式：
- 成功：`{ code: 0, message: "成功", data: ... }`
- 失败：`{ code: 1 或 4xx, message: "错误信息", data: null }`

需登录的接口请在请求头加上：`Authorization: Bearer <token>`

---

## 1. 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/register | 注册。body: username, password, nickname, phone?, email? |
| POST | /api/auth/login | 登录。body: username, password。返回 token、user_id、nickname、user_type |
| GET | /api/auth/profile | 当前用户信息（需登录） |

---

## 2. 书籍与发布

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/books/:bookId | 书籍基础信息 |
| GET | /api/publish/list | 书籍市场列表。query: keyword, publishType(0出售1求购), bookCondition, sort(price_asc/price_desc/distance/condition), minPrice, maxPrice, page, pageSize, longitude, latitude(按距离时必传) |
| GET | /api/publish/map-markers | 地图点位。query: mapLevel, province, city |
| GET | /api/publish/:publishId | 发布详情 |
| POST | /api/publish | 发布书籍（需登录）。body: book_name, book_category, publish_type, book_condition, price, isbn?, author?, publisher?, location?, longitude?, latitude?, description? |
| PUT | /api/publish/:publishId | 更新发布（需登录，本人） |
| DELETE | /api/publish/:publishId | 下架发布（需登录，本人） |

---

## 3. 书架

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/bookshelf | 我的书架。query: shelfType(1收藏2求购3未出售4未收货), page, pageSize |
| POST | /api/bookshelf | 加入书架。body: publish_id, shelf_type, tag_color?, tag_text? |
| PUT | /api/bookshelf/:shelfId | 更新彩带。body: tag_color?, tag_text? |
| DELETE | /api/bookshelf/:shelfId | 移除 |

---

## 4. 订单

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/order/list | 订单列表。query: role(buyer/seller), status(0待付款1待发货2待收货3已完成4已取消), page, pageSize |
| GET | /api/order/:orderId | 订单详情 |
| POST | /api/order | 下单。body: publish_id |
| POST | /api/order/:orderId/pay | 付款 |
| POST | /api/order/:orderId/deliver | 发货（卖家） |
| POST | /api/order/:orderId/receive | 确认收货（买家） |
| POST | /api/order/:orderId/cancel | 取消订单 |

---

## 5. 消息

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/message/list | 消息列表。query: targetUserId?, page, pageSize |
| GET | /api/message/unread-count | 未读数量 |
| POST | /api/message | 发送。body: receive_user_id, msg_content, order_id?, publish_id? |
| PUT | /api/message/:msgId/read | 标记已读 |

---

## 6. 首页数据

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/carbon/stats | 减碳看板：save_trees, reduce_carbon, save_money, total_books |
| GET | /api/track/list | 交易轨迹（飞线）。query: mapLevel, limit |
| GET | /api/recommend | 猜你喜欢。query: limit。可选带 token 做个性化 |

---

## 7. 管理员（需管理员登录）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/admin/users | 用户列表。query: keyword, status, page, pageSize |
| PUT | /api/admin/users/:userId/status | 封禁/解封。body: status(0正常1封禁) |
| DELETE | /api/admin/users/:userId | 删除用户 |
| GET | /api/admin/publish | 发布列表。query: keyword, status, page, pageSize |
| DELETE | /api/admin/publish/:publishId | 删除发布 |

默认管理员：用户名 `admin`，密码 `123456`。首次启动会自动创建（若不存在）。

---

## 健康检查

GET /health → `{ ok: true, message: "流转阁后端服务运行中" }`
