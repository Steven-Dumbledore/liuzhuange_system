<template>
  <div class="register-page">
    <div class="register-card glass-panel animate-pop">
      <h1 class="title">流转阁</h1>
      <p class="subtitle">创建您的新账户</p>
      <form @submit.prevent="onSubmit" class="form">
        <input
          v-model="form.username"
          type="text"
          placeholder="账户"
          class="input"
          required
          autocomplete="username"
        />
        <input
          v-model="form.password"
          type="password"
          placeholder="密码"
          class="input"
          required
          autocomplete="new-password"
        />
        <input
          v-model="form.nickname"
          type="text"
          placeholder="昵称"
          class="input"
          required
        />
        <input
          v-model="form.phone"
          type="tel"
          placeholder="手机（选填）"
          class="input"
        />
        <input
          v-model="form.email"
          type="email"
          placeholder="邮箱（选填）"
          class="input"
        />
        <button type="submit" class="btn-primary" :disabled="loading">立即注册</button>
      </form>
      <p v-if="err" class="err">{{ err }}</p>
      <p class="footer">
        已有账号？<router-link to="/login">返回登录</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../api'

const router = useRouter()
const err = ref('')
const loading = ref(false)
const form = reactive({ username: '', password: '', nickname: '', phone: '', email: '' })

async function onSubmit() {
  err.value = ''
  loading.value = true
  try {
    await auth.register(form)
    alert('注册成功！')
    router.push('/login')
  } catch (e) {
    err.value = e.message || '注册失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-page {
  min-height: calc(100vh - 60px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: var(--bg-gradient); /* 使用全局定义的绿色渐变 */
}

.register-card {
  width: 100%;
  max-width: 400px;
  padding: 2.5rem;
  background: rgba(255, 255, 255, 0.45);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 28px;
  box-shadow: 0 20px 60px rgba(47, 179, 125, 0.15);
}

.title {
  margin: 0 0 0.25rem;
  font-size: 2rem;
  font-weight: 900;
  color: var(--primary-dark);
  text-align: center;
  letter-spacing: 1px;
}

.subtitle {
  margin: 0 0 2rem;
  font-size: 0.95rem;
  color: var(--text-soft);
  text-align: center;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.input {
  width: 100%;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(47, 179, 125, 0.2);
}

.input:focus {
  background: white;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 4px rgba(47, 179, 125, 0.1);
}

.btn-primary {
  width: 100%;
  padding: 0.9rem;
  font-size: 1.05rem;
  font-weight: 800;
  margin-top: 0.5rem;
}

.err {
  margin: 1.2rem 0 0;
  font-size: 0.875rem;
  color: #d42a2a;
  text-align: center;
  background: rgba(212, 42, 42, 0.05);
  padding: 0.6rem;
  border-radius: 10px;
}

.footer {
  margin: 1.8rem 0 0;
  font-size: 0.95rem;
  color: var(--text-soft);
  text-align: center;
}

.footer a {
  color: var(--primary-dark);
  font-weight: 800;
  text-decoration: none;
  margin-left: 0.4rem;
}

.footer a:hover {
  text-decoration: underline;
}

.animate-pop {
  animation: modalPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes modalPop {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
</style>
