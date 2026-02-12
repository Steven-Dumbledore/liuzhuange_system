<template>
  <div class="market-page">
    <!-- 增强版高级搜索面板 -->
    <div class="market-header glass-panel slide-in-top">
      <div class="search-main">
        <h1 class="page-title">书籍市场</h1>
        <div class="search-input-wrapper">
          <input 
            v-model="filters.keyword" 
            type="text" 
            placeholder="搜索书名、ISBN 或作者..." 
            class="glass-input search-box"
            @keyup.enter="loadBooks" 
          />
          <button class="btn-primary main-search-btn" @click="loadBooks">搜索</button>
        </div>
      </div>

      <div class="filter-controls">
        <div class="filter-group">
          <label>书籍类型</label>
          <select v-model="filters.category" class="glass-select" @change="loadBooks">
            <option value="">全部类型</option>
            <option value="文学">文学</option>
            <option value="科技">科技</option>
            <option value="经管">经管</option>
            <option value="艺术">艺术</option>
            <option value="生活">生活</option>
            <option value="教育">教育</option>
            <option value="人文/社科">人文/社科</option>
            <option value="心理/社科">心理/社科</option>
            <option value="技术/算法">技术/算法</option>
          </select>
        </div>

        <div class="filter-group">
          <label>成色</label>
          <select v-model="filters.bookCondition" class="glass-select" @change="loadBooks">
            <option value="">全部</option>
            <option value="10">全新</option>
            <option value="9">九成新</option>
            <option value="8">八成新</option>
            <option value="7">七成新及以下</option>
          </select>
        </div>

        <div class="filter-group">
          <label>价格区间</label>
          <div class="range-inputs">
            <input v-model="filters.minPrice" type="number" placeholder="最低" class="glass-input range-in" />
            <span class="sep">-</span>
            <input v-model="filters.maxPrice" type="number" placeholder="最高" class="glass-input range-in" />
          </div>
        </div>

        <div class="filter-group">
          <label>排序</label>
          <select v-model="filters.sort" class="glass-select" @change="loadBooks">
            <option value="create_time">最新发布</option>
            <option value="price_asc">价格最低</option>
            <option value="price_desc">价格最高</option>
            <option value="condition">成色最好</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 5列网格展示 -->
    <div class="book-container">
      <div v-if="bookList.length" class="book-grid-5">
        <div v-for="book in bookList" :key="book.publish_id" class="book-card glass-panel" @click="openDetail(book)">
          <div class="card-image">
            <img v-if="book.image_url" :src="getFullImageUrl(book.image_url)" class="cover" />
            <div v-else class="placeholder">📖</div>
          </div>
          <div class="card-info">
            <h4 class="book-name" :title="book.book_name">{{ book.book_name }}</h4>
            <div class="book-tags">
              <span class="tag">{{ book.book_category }}</span>
              <span class="tag cond">{{ getConditionLabel(book.book_condition) }}</span>
            </div>
            <div class="card-bottom">
              <span class="price">¥{{ book.price }}</span>
              <span class="location" :title="book.location">📍 {{ book.location || '未知' }}</span>
            </div>
          </div>
        </div>
      </div>
      <div v-else-if="!loading" class="empty-state glass-panel">
        <div class="empty-icon">📂</div>
        <p>没有找到相关书籍，换个关键词试试？</p>
      </div>
      <div v-else class="loading-state">
        <div class="spinner"></div>
        <p>正在载入琳琅满目的书架...</p>
      </div>
    </div>

    <!-- 分页器 -->
    <div class="pagination-area" v-if="total > filters.pageSize">
      <button :disabled="filters.page <= 1" @click="filters.page--; loadBooks()" class="btn-page">上一页</button>
      <span class="page-count">第 {{ filters.page }} 页 / 共 {{ Math.ceil(total / filters.pageSize) }} 页</span>
      <button :disabled="filters.page >= Math.ceil(total / filters.pageSize)" @click="filters.page++; loadBooks()" class="btn-page">下一页</button>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="selectedBook" class="book-modal" @click="selectedBook = null">
      <div class="modal-content glass-panel" @click.stop>
        <button class="close-btn" @click="selectedBook = null">✕</button>
        <div class="modal-main">
          <div class="modal-cover">
            <img v-if="selectedBook.image_url" :src="getFullImageUrl(selectedBook.image_url)" alt="封面" />
            <div v-else class="placeholder">📖</div>
          </div>
          <div class="modal-info">
            <div class="modal-header-info">
              <h3 class="title">{{ selectedBook.book_name }}</h3>
            </div>
            
            <div class="info-grid">
              <div class="info-item">
                <span class="label">价格</span>
                <span class="value price">¥{{ selectedBook.price }}</span>
              </div>
              <div class="info-item">
                <span class="label">成色</span>
                <span class="value">{{ getConditionLabel(selectedBook.book_condition) }}</span>
              </div>
              <div class="info-item">
                <span class="label">类别</span>
                <span class="value">{{ selectedBook.book_category }}</span>
              </div>
              <div class="info-item">
                <span class="label">地点</span>
                <span class="value">📍 {{ selectedBook.location || '未知' }}</span>
              </div>
            </div>

            <div class="description-box" v-if="selectedBook.description">
              <span class="label">书籍介绍</span>
              <p class="desc">{{ selectedBook.description }}</p>
            </div>

            <div class="publisher-info">
              <span class="label">发布者：{{ selectedBook.publisher_nickname }}</span>
            </div>

            <div class="modal-actions">
              <button
                v-if="selectedBook.publish_type === 0"
                class="btn-primary buy-btn"
                @click="buyNow(selectedBook)"
              >
                🛒 立即购买
              </button>
              <button class="btn-primary contact-btn" @click="contactPublisher(selectedBook)">
                💬 联系{{ selectedBook.publish_type === 0 ? '卖家' : '买家' }}
              </button>
              <button class="btn-secondary fav-btn" @click="addToFavorite(selectedBook)">
                ❤️ 收藏
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { publish, bookshelf, order } from '../api'

const router = useRouter()
const route = useRoute()
const bookList = ref([])
const total = ref(0)
const loading = ref(false)
const selectedBook = ref(null)

const filters = reactive({ 
  keyword: '', 
  category: '',
  bookCondition: '',
  minPrice: '',
  maxPrice: '',
  sort: 'create_time',
  page: 1, 
  pageSize: 15 
})

import { BASE } from '../api'

const getFullImageUrl = (url) => url ? (url.startsWith('http') ? url : `${BASE || ''}${url}`) : ''

const getConditionLabel = (val) => {
  if (val >= 10) return '全新'
  if (val >= 9) return '九成新'
  if (val >= 8) return '八成新'
  return '成色一般'
}

async function loadBooks() {
  loading.value = true
  try {
    const data = await publish.list(filters)
    bookList.value = (data && data.list) ? data.list : []
    total.value = (data && data.total) ? data.total : 0
  } catch (e) {
    console.error('加载失败')
  } finally {
    loading.value = false
  }
}

async function openDetail(book) {
  try {
    const data = await publish.get(book.publish_id)
    selectedBook.value = data
    router.push({ query: { ...route.query, publishId: book.publish_id } })
  } catch (e) {
    alert('获取详情失败')
  }
}

function contactPublisher(book) {
  router.push(`/message?userId=${book.user_id}&nickname=${encodeURIComponent(book.publisher_nickname || '')}`)
}

async function buyNow(book) {
  try {
    await order.create({ publish_id: book.publish_id })
    alert('下单成功，请前往订单页面付款')
    selectedBook.value = null
    await loadBooks()
    router.push('/order')
  } catch (e) {
    alert(e.message || '下单失败')
  }
}

async function addToFavorite(book) {
  try {
    await bookshelf.add({
      publish_id: book.publish_id,
      shelf_type: 1
    })
    alert(`已收藏《${book.book_name}》`)
  } catch (e) {
    alert(e.message || '收藏失败')
  }
}

// 监听路由参数，支持直接打开详情
watch(() => route.query.publishId, async (newId) => {
  if (newId && (!selectedBook.value || selectedBook.value.publish_id != newId)) {
    try {
      const data = await publish.get(newId)
      selectedBook.value = data
    } catch (e) {}
  } else if (!newId) {
    selectedBook.value = null
  }
}, { immediate: true })

onMounted(loadBooks)
</script>

<style scoped>
/* 详情弹窗样式 */
.book-modal {
  position: fixed;
  inset: 0;
  background: rgba(10, 30, 20, 0.4);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  position: relative;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24px;
  overflow: hidden;
  padding: 0;
}

.close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(0,0,0,0.05);
  cursor: pointer;
  z-index: 10;
  font-size: 18px;
}

.modal-main {
  display: flex;
  height: 100%;
}

.modal-cover {
  width: 300px;
  background: #f8f9fa;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-cover img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.modal-cover .placeholder {
  font-size: 80px;
}

.modal-info {
  flex: 1;
  padding: 40px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.modal-header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
}

.modal-header-info .title {
  margin: 0;
  font-size: 24px;
  font-weight: 900;
  color: var(--primary-dark);
}

.type-badge {
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: bold;
}
.type-badge.sell { background: #fbbf24; color: #fff; }
.type-badge.buy { background: #60a5fa; color: #fff; }

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item .label {
  font-size: 12px;
  color: var(--text-soft);
  font-weight: bold;
}

.info-item .value {
  font-size: 16px;
  font-weight: 800;
}

.info-item .value.price {
  color: #f59e0b;
  font-size: 20px;
}

.description-box {
  background: rgba(47, 179, 125, 0.05);
  padding: 15px;
  border-radius: 12px;
}

.description-box .label {
  font-size: 12px;
  color: var(--primary-dark);
  font-weight: bold;
  display: block;
  margin-bottom: 8px;
}

.description-box .desc {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-main);
}

.publisher-info {
  font-size: 14px;
  color: var(--text-soft);
}

.modal-actions {
  display: flex;
  gap: 15px;
  margin-top: auto;
}

.modal-actions button {
  flex: 1;
  padding: 12px;
  border-radius: 12px;
  font-weight: 800;
  cursor: pointer;
}

.contact-btn {
  background: var(--primary-color);
  color: #fff;
  border: none;
}

.fav-btn {
  background: transparent;
  border: 1px solid rgba(47, 179, 125, 0.2);
  color: var(--primary-dark);
}

@media (max-width: 768px) {
  .modal-main { flex-direction: column; }
  .modal-cover { width: 100%; height: 250px; }
  .modal-info { padding: 24px; }
}

.market-page { padding: 1.5rem; max-width: 1400px; margin: 0 auto; }

/* 高级搜索面板样式 */
.market-header {
  padding: 2rem;
  border-radius: 28px;
  margin-bottom: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.search-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
}

.page-title {
  margin: 0;
  font-size: 1.8rem;
  font-weight: 900;
  color: var(--primary-dark);
  white-space: nowrap;
}

.search-input-wrapper {
  flex: 1;
  display: flex;
  gap: 0.5rem;
}

.search-box {
  flex: 1;
  border-radius: 99px !important;
}

.main-search-btn {
  border-radius: 99px;
  padding: 0 2rem;
}

.filter-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(47, 179, 125, 0.1);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.filter-group label {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--text-soft);
  padding-left: 0.5rem;
}

.glass-input, .glass-select {
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(47, 179, 125, 0.15);
  color: var(--text-main);
  padding: 0.5rem 1rem;
  border-radius: 12px;
  outline: none;
  transition: 0.3s;
}

.glass-input:focus, .glass-select:focus {
  background: #fff;
  border-color: var(--primary-color);
  box-shadow: 0 0 15px rgba(47, 179, 125, 0.1);
}

.range-inputs {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.range-in { width: 80px; text-align: center; }
.sep { color: var(--text-soft); }

/* 5列网格系统 */
.book-grid-5 {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 1.5rem;
}

.book-card {
  padding: 0.8rem;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
}

.book-card:hover {
  transform: translateY(-8px);
  border-color: var(--primary-color);
  box-shadow: 0 15px 35px rgba(47, 179, 125, 0.15);
}

.card-image {
  width: 100%;
  aspect-ratio: 3/4;
  border-radius: 14px;
  background: rgba(0,0,0,0.05);
  position: relative;
  overflow: hidden;
  margin-bottom: 1rem;
}

.type-tag {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 900;
  z-index: 2;
}
.type-tag.sell { background: #fbbf24; color: #fff; }
.type-tag.buy { background: #60a5fa; color: #fff; }

.cover { width: 100%; height: 100%; object-fit: cover; }
.placeholder { 
  width: 100%; height: 100%; display: flex; 
  align-items: center; justify-content: center; font-size: 3rem; 
}

.card-info { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; }

.book-name {
  margin: 0;
  font-size: 1rem;
  color: var(--text-main);
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-tags { display: flex; gap: 0.4rem; flex-wrap: wrap; }
.tag {
  font-size: 10px;
  background: rgba(47, 179, 125, 0.08);
  color: var(--primary-dark);
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 700;
}
.tag.cond { background: rgba(251, 191, 36, 0.1); color: #d97706; }

.card-bottom {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.price { font-size: 1.25rem; font-weight: 900; color: #f59e0b; }
.location { font-size: 11px; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 60px; }

/* 其他状态 */
.empty-state { padding: 5rem; text-align: center; color: var(--text-soft); }
.empty-icon { font-size: 4rem; margin-bottom: 1rem; opacity: 0.5; }

.loading-state { padding: 5rem; text-align: center; color: var(--primary-color); }
.spinner { 
  width: 40px; height: 40px; border: 4px solid rgba(47, 179, 125, 0.1); 
  border-top-color: var(--primary-color); border-radius: 50%; 
  animation: spin 1s infinite linear; margin: 0 auto 1rem;
}

@keyframes spin { to { transform: rotate(360deg); } }

.pagination-area { 
  display: flex; justify-content: center; align-items: center; 
  gap: 2rem; margin-top: 3rem; 
}
.btn-page { 
  background: rgba(255,255,255,0.4); border: 1px solid rgba(47, 179, 125, 0.2);
  padding: 0.6rem 1.5rem; border-radius: 99px; font-weight: 800; 
}
.btn-page:disabled { opacity: 0.3; }

@media (max-width: 1200px) { .book-grid-5 { grid-template-columns: repeat(4, 1fr); } }
@media (max-width: 900px) { .book-grid-5 { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 600px) { .book-grid-5 { grid-template-columns: repeat(2, 1fr); } }
</style>
