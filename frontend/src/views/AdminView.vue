<template>
  <div class="admin-page">
    <div class="page-header">
      <h1 class="page-title">系统管理后台</h1>
      <div class="tabs glass-panel">
        <button :class="{ active: tab === 'users' }" @click="tab = 'users'; loadUsers()">用户管理</button>
        <button :class="{ active: tab === 'publish' }" @click="tab = 'publish'; loadPublish()">发布管理</button>
        <router-link to="/home" class="back-link">返回首页 ↩</router-link>
      </div>
    </div>

    <div class="content-area">
      <template v-if="tab === 'users'">
        <div class="toolbar glass-panel">
          <div class="search-box">
            <input v-model="userKeyword" type="text" placeholder="搜索账户/昵称..." @keyup.enter="loadUsers" />
            <select v-model="userStatus" @change="loadUsers">
              <option value="">全部状态</option>
              <option value="0">正常</option>
              <option value="1">封禁</option>
            </select>
            <button class="btn-primary" @click="loadUsers">查询</button>
          </div>
        </div>
        
        <div class="table-container glass-panel">
          <table class="modern-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>账户</th>
                <th>昵称</th>
                <th>状态</th>
                <th>注册时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in userList" :key="u.user_id">
                <td><span class="id-badge">{{ u.user_id }}</span></td>
                <td class="bold">{{ u.username }}</td>
                <td>{{ u.nickname }}</td>
                <td>
                  <span :class="['status-tag', u.status === 1 ? 'banned' : 'active']">
                    {{ u.status === 1 ? '已封禁' : '正常' }}
                  </span>
                </td>
                <td class="time">{{ formatDate(u.create_time) }}</td>
                <td>
                  <div class="actions">
                    <button v-if="u.status === 0" class="btn-action danger" @click="setUserStatus(u.user_id, 1)">封禁</button>
                    <button v-else class="btn-action success" @click="setUserStatus(u.user_id, 0)">解封</button>
                    <button class="btn-action danger outline" @click="deleteUser(u.user_id)">删除</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-if="tab === 'publish'">
        <div class="toolbar glass-panel">
          <div class="search-box">
            <input v-model="pubKeyword" type="text" placeholder="搜索书名/ISBN..." @keyup.enter="loadPublish" />
            <select v-model="pubStatus" @change="loadPublish">
              <option value="">全部状态</option>
              <option value="0">待交易</option>
              <option value="1">已成交</option>
              <option value="2">已下架</option>
            </select>
            <button class="btn-primary" @click="loadPublish">查询</button>
          </div>
        </div>

        <div class="table-container glass-panel">
          <table class="modern-table">
            <thead>
              <tr>
                <th>发布ID</th>
                <th>书名</th>
                <th>类型</th>
                <th>价格</th>
                <th>状态</th>
                <th>发布者</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in publishList" :key="p.publish_id">
                <td><span class="id-badge">{{ p.publish_id }}</span></td>
                <td class="bold">{{ p.book_name }}</td>
                <td>
                  <span :class="['type-tag', p.publish_type === 1 ? 'buy' : 'sell']">
                    {{ p.publish_type === 1 ? '求购' : '出售' }}
                  </span>
                </td>
                <td class="price">¥{{ p.price }}</td>
                <td>
                  <span :class="['status-tag', 's-' + p.status]">
                    {{ p.status === 0 ? '待交易' : p.status === 1 ? '已成交' : '已下架' }}
                  </span>
                </td>
                <td>{{ p.publisher_nickname }}</td>
                <td>
                  <div class="actions">
                    <button class="btn-action danger outline" @click="deletePublish(p.publish_id)">删除发布</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { admin } from '../api'

const tab = ref('users')
const userKeyword = ref('')
const userStatus = ref('')
const userList = ref([])
const pubKeyword = ref('')
const pubStatus = ref('')
const publishList = ref([])

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleString()
}

async function loadUsers() {
  try {
    const params = {}
    if (userKeyword.value) params.keyword = userKeyword.value
    if (userStatus.value !== '') params.status = userStatus.value
    const data = await admin.users(params)
    userList.value = (data && data.list) ? data.list : []
  } catch (e) {
    alert(e.message || '加载失败')
  }
}

async function setUserStatus(userId, status) {
  if (!confirm(status === 1 ? '确定封禁该用户？' : '确定解封？')) return
  try {
    await admin.setUserStatus(userId, status)
    loadUsers()
  } catch (e) {
    alert(e.message || '操作失败')
  }
}

async function deleteUser(userId) {
  if (!confirm('确定删除该用户？此操作不可恢复。')) return
  try {
    await admin.deleteUser(userId)
    loadUsers()
  } catch (e) {
    alert(e.message || '操作失败')
  }
}

async function loadPublish() {
  try {
    const params = {}
    if (pubKeyword.value) params.keyword = pubKeyword.value
    if (pubStatus.value !== '') params.status = pubStatus.value
    const data = await admin.publishList(params)
    publishList.value = (data && data.list) ? data.list : []
  } catch (e) {
    alert(e.message || '加载失败')
  }
}

async function deletePublish(publishId) {
  if (!confirm('确定删除该发布？')) return
  try {
    await admin.deletePublish(publishId)
    loadPublish()
  } catch (e) {
    alert(e.message || '操作失败')
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.admin-page {
  padding: 2rem;
  width: 100%;
  max-width: 1600px;
  margin: 0 auto;
  min-height: calc(100vh - 100px);
}

.page-header {
  margin-bottom: 2rem;
}

.page-title {
  font-size: 2rem;
  font-weight: 900;
  color: var(--primary-dark);
  margin-bottom: 1.5rem;
  letter-spacing: 1px;
}

.tabs {
  display: flex;
  gap: 1rem;
  padding: 0.8rem;
  align-items: center;
  border-radius: 20px;
}

.tabs button {
  padding: 0.6rem 1.5rem;
  background: transparent;
  color: var(--text-soft);
  border-radius: 12px;
  font-weight: 800;
  transition: all 0.3s ease;
}

.tabs button.active {
  background: var(--primary-color);
  color: white;
  box-shadow: 0 6px 20px rgba(47, 179, 125, 0.25);
}

.back-link {
  margin-left: auto;
  color: var(--primary-dark);
  font-weight: 800;
  text-decoration: none;
  padding-right: 1rem;
}

.toolbar {
  padding: 1.2rem;
  border-radius: 20px;
  margin-bottom: 1.5rem;
}

.search-box {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.search-box input {
  flex: 1;
  max-width: 400px;
}

.table-container {
  padding: 1.5rem;
  border-radius: 24px;
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0 0.8rem;
}

.modern-table th {
  padding: 1rem;
  text-align: left;
  color: var(--text-soft);
  font-weight: 800;
  font-size: 0.95rem;
  border-bottom: 2px solid rgba(47, 179, 125, 0.1);
}

.modern-table td {
  padding: 1.2rem 1rem;
  background: rgba(255, 255, 255, 0.3);
  vertical-align: middle;
}

.modern-table tr td:first-child { border-radius: 16px 0 0 16px; }
.modern-table tr td:last-child { border-radius: 0 16px 16px 0; }

.id-badge {
  background: rgba(47, 179, 125, 0.1);
  color: var(--primary-dark);
  padding: 0.3rem 0.7rem;
  border-radius: 8px;
  font-weight: 900;
  font-size: 0.85rem;
}

.bold { font-weight: 800; color: var(--text-main); }

.status-tag {
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 800;
}

.status-tag.active { background: #e6f7ef; color: #2fb37d; }
.status-tag.banned { background: #fff1f0; color: #f5222d; }
.status-tag.s-0 { background: #e6f7ff; color: #1890ff; }
.status-tag.s-1 { background: #f6ffed; color: #52c41a; }
.status-tag.s-2 { background: #f5f5f5; color: #8c8c8c; }

.type-tag {
  padding: 0.2rem 0.6rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 800;
}
.type-tag.sell { background: rgba(47, 179, 125, 0.1); color: #2fb37d; }
.type-tag.buy { background: rgba(255, 126, 103, 0.1); color: #ff7e67; }

.price { font-weight: 900; color: var(--primary-dark); font-size: 1.1rem; }
.time { font-size: 0.85rem; color: var(--text-soft); }

.actions { display: flex; gap: 0.6rem; }

.btn-action {
  padding: 0.4rem 0.8rem;
  border-radius: 10px;
  font-size: 0.85rem;
  font-weight: 800;
  cursor: pointer;
}

.btn-action.danger { background: #fff1f0; color: #f5222d; }
.btn-action.danger.outline { background: transparent; border: 1px solid #ffa39e; }
.btn-action.success { background: #f6ffed; color: #52c41a; }

@media (max-width: 1200px) {
  .admin-page { padding: 1rem; }
  .modern-table { font-size: 0.9rem; }
}
</style>
