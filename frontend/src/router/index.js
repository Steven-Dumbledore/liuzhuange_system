import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'Login', component: () => import('../views/LoginView.vue'), meta: { title: '登录' } },
  { path: '/register', name: 'Register', component: () => import('../views/RegisterView.vue'), meta: { title: '注册' } },
  { path: '/home', name: 'Home', component: () => import('../views/HomeView.vue'), meta: { title: '首页', auth: true } },
  { path: '/market', name: 'Market', component: () => import('../views/MarketView.vue'), meta: { title: '书籍市场' } },
  { path: '/publish', name: 'Publish', component: () => import('../views/PublishView.vue'), meta: { title: '发布书籍', auth: true } },
  { path: '/my-publish', name: 'MyPublish', component: () => import('../views/MyPublishView.vue'), meta: { title: '我的发布', auth: true } },
  { path: '/bookshelf', name: 'Bookshelf', component: () => import('../views/BookshelfView.vue'), meta: { title: '我的书架', auth: true } },
  { path: '/message', name: 'Message', component: () => import('../views/MessageView.vue'), meta: { title: '消息中心', auth: true } },
  { path: '/order', name: 'Order', component: () => import('../views/OrderView.vue'), meta: { title: '订单信息', auth: true } },
  { path: '/order/:orderId', name: 'OrderDetail', component: () => import('../views/OrderDetailView.vue'), meta: { title: '订单详情', auth: true } },
  { path: '/admin', name: 'Admin', component: () => import('../views/AdminView.vue'), meta: { title: '管理员', auth: true, admin: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 流转阁` : '流转阁'
  const token = localStorage.getItem('token')
  const user = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()

  if (to.meta.auth && !token) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }
  if (to.meta.admin && user.user_type !== 1) {
    next({ name: 'Home' })
    return
  }
  // 需求：即使本地有 token，每次打开网页也必须先看到登录页
  // 因此不再做“已登录自动跳过登录页”的跳转
  next()
})

export default router
