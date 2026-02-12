<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="title">流转阁</h1>
      <p class="subtitle">登录您的账户</p>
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
          autocomplete="current-password"
        />
        <button type="submit" class="btn-primary" :disabled="loading">登录</button>
      </form>
      <p v-if="err" class="err">{{ err }}</p>
      <p class="footer">
        没有账号？<router-link to="/register">立即注册</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { auth } from '../api'

const router = useRouter()
const route = useRoute()
const err = ref('')
const loading = ref(false)
const form = reactive({ username: '', password: '' })

async function onSubmit() {
  err.value = ''
  loading.value = true
  try {
    const data = await auth.login(form)
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data))
    router.push(route.query.redirect || '/home')
  } catch (e) {
    err.value = e.message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: calc(100vh - 60px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: var(--bg-gradient);
}

.login-card {
  width: 100%;
  max-width: 380px;
  padding: 2.2rem;
  background: rgba(255, 255, 255, 0.45);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 24px;
  box-shadow: 0 18px 50px rgba(47, 179, 125, 0.14);
}

.title {
  margin: 0 0 0.25rem;
  font-size: 1.9rem;
  font-weight: 900;
  color: var(--primary-dark);
  text-align: center;
  letter-spacing: 1px;
}

.subtitle {
  margin: 0 0 1.8rem;
  font-size: 0.95rem;
  color: var(--text-soft);
  text-align: center;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input {
  width: 100%;
}

.btn-primary {
  width: 100%;
}

.err {
  margin: 1rem 0 0;
  font-size: 0.875rem;
  color: #d42a2a;
  text-align: center;
}

.footer {
  margin: 1.6rem 0 0;
  font-size: 0.9rem;
  color: var(--text-soft);
  text-align: center;
}

.footer a {
  color: var(--primary-dark);
  font-weight: 800;
}
</style>
