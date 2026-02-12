<template>
  <div class="order-detail-page">
    <router-link to="/order" class="back">← 返回订单列表</router-link>
    <div v-if="order" class="card">
      <p class="no">订单号：{{ order.order_no }}</p>
      <p class="status">状态：{{ statusText(order.order_status) }}</p>
      <h4>{{ order.book_name }}</h4>
      <p class="meta">¥{{ order.order_amount }} · {{ order.book_category }}</p>
      <p>卖家：{{ order.seller_nickname }}</p>
      <p>买家：{{ order.buyer_nickname }}</p>
      <div class="actions">
        <button class="btn" @click="contact">联系{{ isBuyer ? '卖家' : '买家' }}</button>
        <button class="btn primary" v-if="isBuyer && order.order_status === 2" @click="receive">确认收货</button>
        <button class="btn" v-if="order.order_status === 0 || order.order_status === 1" @click="cancel">取消订单</button>
      </div>
    </div>
    <p v-else-if="!loading" class="empty">订单不存在</p>
    <p v-else class="loading">加载中...</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { order as orderApi } from '../api'

const route = useRoute()
const router = useRouter()
const orderId = route.params.orderId
const order = ref(null)
const loading = ref(true)
const myId = computed(() => {
  try { return JSON.parse(localStorage.getItem('user') || '{}').user_id } catch { return null }
})
const isBuyer = computed(() => order.value && order.value.buyer_id === myId.value)

function statusText(v) {
  const m = { 0: '待付款', 1: '待发货', 2: '待收货', 3: '已完成', 4: '已取消' }
  return m[v] ?? '未知'
}

async function load() {
  try {
    const data = await orderApi.get(orderId)
    order.value = data
  } catch (_) {
    order.value = null
  } finally {
    loading.value = false
  }
}

function contact() {
  if (!order.value) return
  const isBuyerRole = order.value.buyer_id === myId.value
  const targetId = isBuyerRole ? order.value.seller_id : order.value.buyer_id
  const nickname = isBuyerRole ? order.value.seller_nickname : order.value.buyer_nickname
  router.push(`/message?userId=${targetId}&nickname=${encodeURIComponent(nickname || '用户')}`)
}

async function receive() {
  try {
    await orderApi.receive(orderId)
    load()
  } catch (e) { alert(e.message || '操作失败') }
}

async function cancel() {
  if (!confirm('确定取消订单？')) return
  try {
    await orderApi.cancel(orderId)
    router.push('/order')
  } catch (e) { alert(e.message || '操作失败') }
}

onMounted(load)
</script>

<style scoped>
.order-detail-page { padding: 1rem; max-width: 560px; margin: 0 auto; }
.back { display: inline-block; margin-bottom: 1rem; color: #64b5f6; text-decoration: none; }
.card {
  padding: 1.4rem;
  background: rgba(255, 255, 255, 0.45);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 20px;
  border: 1px solid rgba(47, 179, 125, 0.35);
  box-shadow: 0 12px 40px rgba(47, 179, 125, 0.12);
}
.card .no, .card .status { margin: 0 0 0.5rem; font-size: 0.9rem; color: var(--text-soft); }
.card h4 { margin: 0.5rem 0; color: var(--text-main); }
.card .meta { margin: 0.5rem 0; color: var(--primary-dark); font-weight: 800; }
.actions { margin-top: 1rem; }
.btn { padding: 0.5rem 1rem; margin-right: 0.5rem; border-radius: 6px; cursor: pointer; background: #1a1a2e; color: #eee; border: 1px solid #555; }
.btn.primary { background: #4caf50; border-color: #4caf50; color: #fff; }
.empty, .loading { color: #8b9dc3; margin: 0; }
</style>
