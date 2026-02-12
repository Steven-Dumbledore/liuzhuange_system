<template>
  <div class="order-page">
    <div class="page-header">
      <h1 class="page-title">订单信息</h1>
      <p class="hint">查看并管理您的购买与出售订单</p>
    </div>

    <div class="toolbar glass-panel">
      <div class="tabs">
        <button :class="{ active: role === 'buyer' }" @click="role = 'buyer'; load()">我买的</button>
        <button :class="{ active: role === 'seller' }" @click="role = 'seller'; load()">我卖的</button>
      </div>

      <div class="filters">
        <select v-model="status" @change="load()">
          <option value="">全部状态</option>
          <option value="0">待付款</option>
          <option value="1">待发货</option>
          <option value="2">待收货</option>
          <option value="3">已完成</option>
          <option value="4">已取消</option>
        </select>
      </div>
    </div>

    <div class="list" v-if="list.length">
      <div v-for="item in list" :key="item.order_id" class="card glass-panel">
        <div class="card-body">
          <p class="no">订单号：{{ item.order_no }}</p>
          <h4 class="title">{{ item.book_name }}</h4>
          <p class="meta">金额：<span class="money">¥{{ item.order_amount }}</span></p>
          <p class="counterpart">对方：{{ item.counterpart_nickname }}</p>
        </div>

        <div class="card-actions">
          <!-- 状态标签框 -->
          <div class="status-box" :class="'s-' + item.order_status">
            {{ statusText(item.order_status) }}
          </div>
          
          <button v-if="role === 'buyer' && item.order_status === 0" class="btn-primary btn-sm" @click="pay(item.order_id)">付款</button>
          <button v-if="role === 'seller' && item.order_status === 1" class="btn-primary btn-sm" @click="deliver(item.order_id)">发货</button>
          <button v-if="role === 'buyer' && item.order_status === 2" class="btn-primary btn-sm" @click="receive(item.order_id)">确认收货</button>
          <button v-if="(item.order_status === 0 || item.order_status === 1)" class="btn-secondary btn-sm" @click="cancel(item.order_id)">取消</button>
          <router-link :to="'/order/' + item.order_id" class="btn-secondary btn-sm btn-link-box">详情</router-link>
        </div>
      </div>
    </div>

    <p v-else-if="!loading" class="empty">暂无订单</p>
    <p v-else class="loading">加载中...</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { order } from '../api'

const router = useRouter()
const role = ref('buyer')
const status = ref('')
const list = ref([])
const loading = ref(false)

function statusText(v) {
  const m = { 0: '待付款', 1: '待发货', 2: '待收货', 3: '已完成', 4: '已取消' }
  return m[v] ?? '未知'
}

async function load() {
  loading.value = true
  try {
    const params = { role: role.value }
    if (status.value !== '') params.status = status.value
    const data = await order.list(params)
    // 直接使用返回的 data 负载（已在 api/index.js 中处理过一层）
    list.value = (data && data.list) ? data.list : []
  } catch (e) {
    console.error('订单加载失败:', e)
  } finally {
    loading.value = false
  }
}

async function pay(orderId) {
  try {
    await order.pay(orderId)
    load()
  } catch (e) { alert(e.message || '操作失败') }
}
async function deliver(orderId) {
  try {
    await order.deliver(orderId)
    load()
  } catch (e) { alert(e.message || '操作失败') }
}
async function receive(orderId) {
  try {
    await order.receive(orderId)
    load()
  } catch (e) { alert(e.message || '操作失败') }
}
async function cancel(orderId) {
  if (!confirm('确定取消订单？')) return
  try {
    await order.cancel(orderId)
    load()
  } catch (e) { alert(e.message || '操作失败') }
}

onMounted(load)
</script>

<style scoped>
.order-page {
  padding: 0;
}

.page-header {
  margin-bottom: 1.2rem;
}

.page-title {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 900;
  color: var(--primary-dark);
}

.hint {
  margin-top: 0.5rem;
  color: var(--text-soft);
  font-size: 0.95rem;
}

.toolbar {
  padding: 0.8rem;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.2rem;
}

.tabs {
  display: flex;
  gap: 0.5rem;
}

.tabs button {
  padding: 0.55rem 1.1rem;
  background: transparent;
  color: var(--text-soft);
  border-radius: 12px;
  font-weight: 800;
}

.tabs button.active {
  background: var(--primary-color);
  color: white;
  box-shadow: 0 6px 18px rgba(47, 179, 125, 0.18);
}

.list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.card {
  position: relative;
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  padding: 1.4rem;
  border-radius: 22px;
  overflow: hidden;
}

.status-box {
  padding: 0.55rem 0.95rem;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 900;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background: rgba(255, 255, 255, 0.55);
  color: var(--text-main);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.status-box.s-0 { background: rgba(255, 126, 103, 0.15); border-color: rgba(255, 126, 103, 0.35); color: #c2410c; }
.status-box.s-1 { background: rgba(91, 140, 255, 0.15); border-color: rgba(91, 140, 255, 0.35); color: #1d4ed8; }
.status-box.s-2 { background: rgba(255, 219, 110, 0.22); border-color: rgba(255, 219, 110, 0.5); color: #4b3b12; }
.status-box.s-3 { background: rgba(47, 179, 125, 0.14); border-color: rgba(47, 179, 125, 0.35); color: #047857; }
.status-box.s-4 { background: rgba(94, 125, 117, 0.15); border-color: rgba(94, 125, 117, 0.35); color: #334155; }

.no {
  margin: 0 0 0.4rem;
  font-size: 0.85rem;
  color: var(--text-soft);
}

.title {
  margin: 0 0 0.4rem;
  font-size: 1.15rem;
  color: var(--text-main);
}

.meta, .counterpart {
  margin: 0.25rem 0;
  font-size: 0.9rem;
  color: var(--text-soft);
}

.money {
  font-weight: 900;
  color: var(--primary-dark);
}

.card-actions {
  display: flex;
  gap: 0.6rem;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.btn-sm {
  padding: 0.55rem 0.95rem;
  border-radius: 12px;
}

.btn-link {
  color: var(--primary-dark);
  text-decoration: none;
  font-weight: 900;
}

.btn-link:hover { text-decoration: underline; }

.empty, .loading {
  color: var(--text-soft);
  text-align: center;
  padding: 3rem;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 20px;
  border: 1px dashed rgba(47, 179, 125, 0.3);
}

@media (max-width: 768px) {
  .toolbar { flex-direction: column; align-items: stretch; }
  .card { flex-direction: column; }
  .status-pill { position: static; align-self: flex-end; margin-bottom: 0.6rem; }
  .card-actions { justify-content: flex-start; }
}
</style>
