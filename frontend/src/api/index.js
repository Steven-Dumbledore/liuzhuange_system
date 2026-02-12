/**
 * 请求后端 API：开发时走 Vite 代理，base 为空即同源
 */
export const BASE = import.meta.env.VITE_API_BASE || ''

function getToken() {
  return localStorage.getItem('token') || ''
}

export async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers,
  })
  const data = await res.json().catch(() => ({}))

  // 后端统一返回 { code, data, message }
  // - code === 0 视为成功，返回 data 字段（业务数据）
  // - code 为空（例如第三方/静态接口）则返回整个响应体
  if (res.ok) {
    if (data && typeof data === 'object' && 'code' in data) {
      if (data.code === 0) return data.data
      throw new Error(data.message || '请求失败')
    }
    return data
  }

  throw new Error(data.message || `请求失败(${res.status})`)
}

export const auth = {
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  profile: () => request('/api/auth/profile'),
  update: (body) => request('/api/auth/update', { method: 'PUT', body: JSON.stringify(body) }),
}
export const portrait = {
  get: () => request('/api/portrait'),
  save: (body) => request('/api/portrait', { method: 'POST', body: JSON.stringify(body) }),
}
export const common = {
  upload: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return fetch(`${BASE}/api/common/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      },
      body: formData
    }).then(res => res.json())
  }
}
export const publish = {
  list: (params) => request('/api/publish/list?' + new URLSearchParams(params).toString()),
  myList: () => request('/api/publish/my-list'),
  get: (id) => request(`/api/publish/${id}`),
  create: (body) => request('/api/publish', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/publish/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/api/publish/${id}`, { method: 'DELETE' }),
  mapMarkers: (params) => request('/api/publish/map-markers?' + new URLSearchParams(params || {}).toString()),
}
export const bookshelf = {
  list: (params) => request('/api/bookshelf?' + new URLSearchParams(params || {}).toString()),
  add: (body) => request('/api/bookshelf', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/bookshelf/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/api/bookshelf/${id}`, { method: 'DELETE' }),
}
export const order = {
  list: (params) => request('/api/order/list?' + new URLSearchParams(params || {}).toString()),
  get: (id) => request(`/api/order/${id}`),
  create: (body) => request('/api/order', { method: 'POST', body: JSON.stringify(body) }),
  pay: (id) => request(`/api/order/${id}/pay`, { method: 'POST' }),
  deliver: (id) => request(`/api/order/${id}/deliver`, { method: 'POST' }),
  receive: (id) => request(`/api/order/${id}/receive`, { method: 'POST' }),
  cancel: (id) => request(`/api/order/${id}/cancel`, { method: 'POST' }),
}
export const message = {
  list: (params) => request('/api/message/list?' + new URLSearchParams(params || {}).toString()),
  unreadCount: () => request('/api/message/unread-count'),
  send: (body) => request('/api/message', { method: 'POST', body: JSON.stringify(body) }),
  markRead: (id) => request(`/api/message/${id}/read`, { method: 'PUT' }),
  deleteConversation: (targetUserId) => request(`/api/message/conversation/${targetUserId}`, { method: 'DELETE' }),
  markConversationRead: (targetUserId) => request(`/api/message/conversation/${targetUserId}/read`, { method: 'PUT' }),
}
export const carbon = {
  stats: () => request('/api/carbon/stats'),
}
export const track = {
  list: (params) => request('/api/track/list?' + new URLSearchParams(params || {}).toString()),
}
export const stats = {
  overview: () => request('/api/stats/overview'),
}
export const recommend = {
  list: (params) => request('/api/recommend?' + new URLSearchParams(params || {}).toString()),
  track: (body) => request('/api/recommend/track', { method: 'POST', body: JSON.stringify(body) }),
}
export const admin = {
  users: (params) => request('/api/admin/users?' + new URLSearchParams(params || {}).toString()),
  setUserStatus: (userId, status) => request(`/api/admin/users/${userId}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteUser: (userId) => request(`/api/admin/users/${userId}`, { method: 'DELETE' }),
  publishList: (params) => request('/api/admin/publish?' + new URLSearchParams(params || {}).toString()),
  deletePublish: (publishId) => request(`/api/admin/publish/${publishId}`, { method: 'DELETE' }),
}
