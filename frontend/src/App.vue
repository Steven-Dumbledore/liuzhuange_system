<template>
  <div id="app">
    <header class="topbar" v-if="showHeader">
      <div class="topbar-inner">
        <router-link :to="user ? '/home' : '/market'" class="brand">
          <div class="brand-content">
            <span class="brand-name">🍃 流转阁</span>
            <span class="brand-sub">ECO-LOOP DASHBOARD</span>
          </div>
        </router-link>

        <nav class="nav">
          <router-link to="/home">首页</router-link>
          <router-link to="/market">书籍市场</router-link>
          <router-link v-if="user" to="/publish">发布书籍</router-link>
          <router-link v-if="user" to="/bookshelf">我的书架</router-link>
          <router-link v-if="user" to="/message">消息中心</router-link>
          <router-link v-if="user" to="/order">订单信息</router-link>
          <router-link v-if="user && user.user_type === 1" to="/admin">管理端</router-link>
        </nav>

        <div class="account">
          <template v-if="user">
            <div class="user-pill" @click="toggleMenu">
              <span class="avatar-circle">{{ (user.nickname || user.username || 'U').slice(0, 1).toUpperCase() }}</span>
              <span class="account-name">{{ user.nickname || user.username }}</span>
              <span class="chev" :class="{ open: showMenu }">▾</span>
            </div>
            <div v-if="showMenu" class="account-menu glass-panel animate-pop" @click.stop>
              <button type="button" class="menu-item" @click="openProfileEdit">修改资料</button>
              <button type="button" class="menu-item logout-btn" @click="logout">登出</button>
            </div>
          </template>
          <template v-else>
            <router-link class="login-btn" to="/login">登录</router-link>
          </template>
        </div>
      </div>
    </header>

    <!-- 个人资料修改弹窗 -->
    <div v-if="showProfileModal" class="modal-overlay" @click.self="showProfileModal = false">
      <div class="modal-content glass-panel animate-pop">
        <div class="modal-header">
          <h3>👤 修改个人资料</h3>
          <button class="close-btn" @click="showProfileModal = false">✕</button>
        </div>
        <form @submit.prevent="handleUpdateProfile" class="profile-form">
          <div class="profile-grid">
          <div class="form-group">
            <label>昵称</label>
            <input v-model="profileForm.nickname" type="text" placeholder="设置您的昵称" required />
          </div>
          <div class="form-group">
            <label>手机号</label>
            <input v-model="profileForm.phone" type="tel" placeholder="联系电话" />
          </div>
          <div class="form-group">
            <label>邮箱</label>
            <input v-model="profileForm.email" type="email" placeholder="常用邮箱" />
          </div>
            <div class="form-group">
              <label>职业</label>
              <input v-model="profileForm.profession" type="text" placeholder="您的职业" />
            </div>
            <div class="form-group">
              <label>性别</label>
              <select v-model="profileForm.gender">
                <option :value="0">保密</option>
                <option :value="1">男</option>
                <option :value="2">女</option>
              </select>
            </div>
            <div class="form-group">
              <label>年龄</label>
              <input v-model.number="profileForm.age" type="number" placeholder="年龄" />
            </div>
          </div>

          <hr class="divider" />
          <div class="pwd-section">
            <p class="section-hint">🛡️ 如需修改密码，请填写下方信息：</p>
            <div class="profile-grid">
            <div class="form-group">
              <label>原密码</label>
              <input v-model="profileForm.oldPassword" type="password" placeholder="输入当前密码" />
            </div>
            <div class="form-group">
              <label>新密码</label>
              <input v-model="profileForm.newPassword" type="password" placeholder="设置新密码" />
            </div>
            <div class="form-group">
              <label>确认新密码</label>
              <input v-model="profileForm.confirmPassword" type="password" placeholder="再次输入新密码" />
              </div>
            </div>
          </div>
          
          <div class="modal-actions">
            <button type="button" class="btn-secondary" @click="showProfileModal = false">取消</button>
            <button type="submit" class="btn-primary" :disabled="updating">保存修改</button>
          </div>
        </form>
      </div>
    </div>

    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { auth } from './api'

const router = useRouter()
const route = useRoute()
const user = ref(null)
const showMenu = ref(false)
const showProfileModal = ref(false)
const updating = ref(false)

const profileForm = reactive({
  nickname: '', phone: '', email: '', gender: 0, age: null, profession: '',
  oldPassword: '', newPassword: '', confirmPassword: ''
})

const showHeader = computed(() => {
  return route.path !== '/login' && route.path !== '/register' && route.path !== '/'
})

function loadUser() {
  try {
    const raw = localStorage.getItem('user')
    if (raw) {
      user.value = JSON.parse(raw)
      profileForm.nickname = user.value.nickname || ''
      profileForm.phone = user.value.phone || ''
      profileForm.email = user.value.email || ''
      profileForm.gender = user.value.gender || 0
      profileForm.age = user.value.age || null
      profileForm.profession = user.value.profession || ''
      profileForm.oldPassword = ''; profileForm.newPassword = ''; profileForm.confirmPassword = ''
    } else { user.value = null }
  } catch (_) { user.value = null }
}

function openProfileEdit() { showMenu.value = false; loadUser(); showProfileModal.value = true }

async function handleUpdateProfile() {
  if (profileForm.newPassword || profileForm.oldPassword || profileForm.confirmPassword) {
    if (!profileForm.oldPassword) return alert('请输入原密码')
    if (profileForm.newPassword !== profileForm.confirmPassword) return alert('两次输入的新密码不一致')
  }
  updating.value = true
  try {
    await auth.update(profileForm)
    alert('资料更新成功')
    if (profileForm.newPassword) { alert('密码已修改，请重新登录'); logout() } 
    else { loadUser(); showProfileModal.value = false }
  } catch (e) { alert(e.message || '更新失败') } 
  finally { updating.value = false }
}

function logout() {
  localStorage.removeItem('token'); localStorage.removeItem('user')
  // 清理画像提示标记，确保下次登录能重新弹出
  sessionStorage.removeItem('portrait_prompted')
  user.value = null; showMenu.value = false; router.push('/login')
}

function toggleMenu() { showMenu.value = !showMenu.value }
function onDocClick(e) { if (!e.target.closest('.account')) showMenu.value = false }

onMounted(() => { loadUser(); document.addEventListener('click', onDocClick) })
onBeforeUnmount(() => { document.removeEventListener('click', onDocClick) })
router.afterEach(() => { loadUser(); showMenu.value = false })
</script>

<style>
#app { min-height: 100vh; display: flex; flex-direction: column; }

.topbar {
  position: sticky; top: 0; z-index: 1000;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border-bottom: 1px solid rgba(47, 179, 125, 0.15);
}

.topbar-inner {
  max-width: 1400px; margin: 0 auto;
  padding: 0.7rem 1.5rem;
  display: flex; justify-content: space-between; align-items: center;
}

.brand { display: flex; align-items: center; gap: 0.8rem; text-decoration: none; }
.brand-content { display: flex; flex-direction: column; line-height: 1.1; }
.brand-name { font-size: 1.4rem; font-weight: 900; color: var(--primary-dark); letter-spacing: 1px; }
.brand-sub { font-size: 0.6rem; color: var(--text-soft); font-weight: 800; letter-spacing: 1.5px; opacity: 0.7; }

.nav { display: flex; align-items: center; gap: 0.8rem; }
.nav a {
  padding: 0.5rem 1rem; border-radius: 99px;
  color: var(--text-soft); text-decoration: none; font-weight: 700; transition: 0.3s;
}
.nav a:hover, .nav a.router-link-active { background: rgba(47, 179, 125, 0.1); color: var(--primary-dark); }

.account { position: relative; }
.user-pill {
  display: flex; align-items: center; gap: 8px; padding: 5px 12px;
  background: white; border-radius: 99px; border: 1px solid rgba(47, 179, 125, 0.2);
  cursor: pointer; box-shadow: 0 4px 12px rgba(47, 179, 125, 0.08); transition: 0.3s;
}
.user-pill:hover { border-color: var(--primary-color); transform: translateY(-1px); }
.avatar-circle {
  width: 28px; height: 28px; background: var(--primary-color); color: white;
  border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 13px;
}
.account-name { font-size: 14px; font-weight: 700; color: var(--text-main); }
.chev { font-size: 12px; opacity: 0.5; transition: 0.3s; }
.chev.open { transform: rotate(180deg); }

.account-menu {
  position: absolute; top: 120%; right: 0; min-width: 150px;
  padding: 0.5rem; border-radius: 16px; z-index: 1001; background: #fff;
}
.menu-item {
  width: 100%; padding: 0.7rem 1rem; text-align: left;
  border-radius: 10px; font-weight: 700; color: var(--text-main);
  background: none; border: none; cursor: pointer;
}
.menu-item:hover { background: rgba(47, 179, 125, 0.08); color: var(--primary-dark); }
.logout-btn { color: #f87171 !important; }

.login-btn {
  padding: 0.6rem 1.5rem; border-radius: 99px;
  background: var(--primary-color); color: white; font-weight: 800; text-decoration: none;
}

.main { flex: 1; }

.modal-overlay {
  position: fixed; inset: 0; background: rgba(10, 30, 20, 0.3);
  backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 2000;
}
.modal-content { width: 95%; max-width: 700px; padding: 2rem; border-radius: 28px; background: #fff; }
.profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; }
.profile-form { display: flex; flex-direction: column; gap: 1.2rem; }
@media (max-width: 640px) {
  .profile-grid { grid-template-columns: 1fr; }
}
.form-group { display: flex; flex-direction: column; gap: 0.5rem; }
.form-group label { font-weight: 700; font-size: 0.9rem; color: var(--text-main); }
.divider { border: none; border-top: 1px solid rgba(47, 179, 125, 0.1); margin: 0.5rem 0; }
.pwd-section { background: rgba(47, 179, 125, 0.03); padding: 1.2rem; border-radius: 16px; display: flex; flex-direction: column; gap: 1rem; }
.section-hint { font-size: 0.85rem; font-weight: 800; color: var(--primary-dark); margin: 0; }

.animate-pop { animation: modalPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
@keyframes modalPop { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
</style>
