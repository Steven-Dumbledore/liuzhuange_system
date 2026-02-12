<template>
  <div class="bookshelf-page">
    <div class="page-header">
      <h1 class="page-title">我的书架</h1>
      <p class="hint">管理您收藏、发布以及交易中的书籍</p>
    </div>

    <div class="tabs glass-panel">
      <button 
        v-for="t in shelfTypes" 
        :key="t.value" 
        :class="{ active: shelfType === t.value }" 
        @click="shelfType = t.value; load()"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="list" v-if="list.length">
      <div v-for="item in list" :key="item.shelf_id" class="card glass-panel">
        <div class="ribbon" :style="{ background: getStatusInfo(item).color }">
          {{ getStatusInfo(item).text }}
        </div>
        <div class="card-body">
          <h4 class="title">{{ item.book_name }}</h4>
          <p class="meta">{{ item.book_category }} · {{ conditionText(item.book_condition) }}</p>
          <p class="price">¥{{ item.price }}</p>
        </div>
        <div class="card-actions">
          <router-link :to="'/market?publishId=' + item.publish_id" class="btn-secondary btn-sm btn-link-box">查看</router-link>
          <button type="button" class="btn-secondary btn-sm" @click="contact(item)">
            联系{{ String(item.shelf_type) === '3' ? '买家' : '卖家' }}
          </button>
          <button type="button" class="btn-secondary btn-sm" @click="remove(item.shelf_id)">移除</button>
        </div>
      </div>
    </div>
    <p v-else-if="!loading" class="empty">暂无数据</p>
    <p v-else class="loading">加载中...</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { bookshelf } from '../api'

const router = useRouter()

const shelfTypes = [
  { value: '', label: '全部' },
  { value: '1', label: '收藏' },
  { value: '2', label: '求购' },
  { value: '3', label: '未出售' },
  { value: '4', label: '未收货' },
]
const shelfType = ref('')
const list = ref([])
const loading = ref(false)

function conditionText(v) {
  const m = { 1: '全新', 2: '9成新', 3: '8成新', 4: '7成新及以下' }
  return m[v] || '成色'
}

function getStatusInfo(item) {
  // 根据 shelf_type 返回对应的彩带文字和颜色
  const type = String(item.shelf_type)
  const map = {
    '1': { text: '收藏中', color: '#5b8cff' },
    '2': { text: '求购中', color: '#ff7e67' },
    '3': { text: '待出售', color: '#2fb37d' },
    '4': { text: '待收货', color: '#ffdb6e' }
  }
  return map[type] || { text: '书架', color: '#2fb37d' }
}

async function load() {
  loading.value = true
  try {
    const params = {}
    if (shelfType.value !== '') params.shelfType = shelfType.value
    const data = await bookshelf.list(params)
    list.value = (data && data.list) ? data.list : []
  } catch (_) {}
  finally { loading.value = false }
}

function contact(item) {
  const otherUserId = item.user_id
  if (!otherUserId) {
    alert('缺少对方用户信息，无法联系')
    return
  }
  router.push(`/message?userId=${otherUserId}&nickname=${encodeURIComponent(item.nickname || '用户')}`)
}

async function remove(shelfId) {
  if (!confirm('确定从书架移除？')) return
  try {
    await bookshelf.remove(shelfId)
    load()
  } catch (e) {
    alert(e.message || '移除失败')
  }
}

onMounted(load)
</script>

<style scoped>
.bookshelf-page {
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

.tabs {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 1.5rem;
  padding: 0.6rem;
  border-radius: 14px;
}

.tabs button {
  padding: 0.5rem 1.2rem;
  background: transparent;
  color: var(--text-soft);
  border-radius: 10px;
  font-weight: 700;
  transition: all 0.3s ease;
}

.tabs button.active {
  background: var(--primary-color);
  color: white;
  box-shadow: 0 4px 12px rgba(47, 179, 125, 0.2);
}

.list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.2rem;
}

.card {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 1.5rem;
  padding-top: 2rem;
  overflow: hidden;
  transition: all 0.3s ease;
}

.card:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.9);
}

.ribbon {
  position: absolute;
  top: 0;
  left: 0;
  padding: 0.3rem 1rem;
  font-size: 0.75rem;
  font-weight: 800;
  color: #fff;
  border-radius: 0 0 12px 0;
  box-shadow: 2px 2px 8px rgba(0,0,0,0.1);
  letter-spacing: 0.5px;
}

.card-body .title {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  color: var(--text-main);
}

.card-body .meta {
  margin: 0.25rem 0;
  font-size: 0.9rem;
  color: var(--text-soft);
}

.card-body .price {
  margin-top: 0.8rem;
  color: var(--primary-dark);
  font-weight: 800;
  font-size: 1.2rem;
}

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  align-items: flex-end;
}

.btn-link {
  color: var(--primary-dark);
  font-weight: 800;
  font-size: 0.95rem;
}

.btn-link-box {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
  border-radius: 8px;
}

.empty, .loading {
  color: var(--text-soft);
  text-align: center;
  padding: 3rem;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 20px;
  border: 1px dashed rgba(47, 179, 125, 0.3);
}

@media (max-width: 640px) {
  .list { grid-template-columns: 1fr; }
}
</style>
