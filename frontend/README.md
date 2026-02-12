# 流转阁 - 前端

Vue 3 + Vite 项目，与流转阁后端 API 对接。

## 环境要求

- Node.js 18+
- 后端服务运行在 `http://localhost:3001`（见根目录后端说明；端口以 `.env` 为准）

## 安装与运行

```bash
cd frontend
npm install
npm run dev
```

浏览器访问：**http://localhost:5173**

若 `npm install` 报错 Invalid Version，可尝试：`npm cache clean --force` 后重试，或删除 `node_modules` 与 `package-lock.json` 再执行 `npm install`，并确认在 `frontend` 目录下执行。

## 高德地图（可选）

首页中间「实时流转路线」地图支持高德地图实景与飞线。未配置 Key 时显示示意中国轮廓与轨迹线。

配置步骤：

1. 在 [高德开放平台](https://console.amap.com/) 申请 Web 端 Key。
2. 在 `frontend` 下新建或编辑 `.env.development`，增加：
   ```env
   VITE_AMAP_KEY=您的key
   ```
3. 重启 `npm run dev`。配置成功后将加载高德地图，显示中国地图与交易轨迹飞线；进入省/市实景与图书点位需在组件中按高德 API 扩展。

## 项目结构

```
frontend/
├── src/
│   ├── api/           # 接口封装（auth、publish、bookshelf、order、message、carbon、track、recommend、admin）
│   ├── components/   # CarbonPanel 减碳看板、FlowMap 流转地图
│   ├── router/       # 路由：登录优先，auth/admin 校验
│   ├── views/        # 登录、注册、首页、书籍市场、发布、书架、消息、订单、订单详情、管理端
│   ├── App.vue       # 顶栏：流转阁、书籍市场、发布、书架、消息、订单、账户/登出、管理端入口（管理员）
│   └── main.js
├── vite.config.js    # 开发代理 /api、/health → 后端
└── .env.example      # VITE_API_BASE、VITE_AMAP_KEY 说明
```

## 已实现功能

- **入口**：访问网站先进入登录页，无账号可注册；登录后跳转首页。
- **顶栏**：网站名「流转阁」，入口：书籍市场、发布书籍、我的书架、消息中心、订单信息，右侧为当前账户信息与登出；管理员多「管理端」入口。
- **首页（数据大屏）**  
  - 左侧：绿色减碳数据看板（挽救树木、减少碳排放、节约金额、累计流转书籍）。  
  - 中间：实时流转路线地图（中国地图 + 交易轨迹飞线；可配置高德 Key 实景与点位）。  
  - 下方：猜你喜欢推荐书籍（对接推荐接口）。
- **书籍市场**：列表、搜索、按类型/成色/价格排序与筛选，可查看、收藏、购买（需登录）。
- **发布书籍**：出售/求购，必填书名、类别、成色、价格；选填 ISBN、作者、出版社、定位、描述等。
- **我的书架**：收藏、求购、未出售、未收货等状态，彩带标记，可查看、移除。
- **消息中心**：会话列表、与对方消息列表、发送消息。
- **订单信息**：我买的/我卖的，按状态筛选，付款、发货、确认收货、取消；订单详情页可确认收货或取消。
- **登录/注册**：与后端 `/api/auth` 对接，token 存 localStorage，请求自动带 Authorization。
- **管理端**：仅管理员可访问；用户管理（封禁/解封、删除）、发布管理（删除）。

## 构建

```bash
npm run build
```

产物在 `dist/`，可部署到任意静态服务器；生产环境需将 API 请求指向实际后端（如 Nginx 反向代理或配置 `VITE_API_BASE`）。
