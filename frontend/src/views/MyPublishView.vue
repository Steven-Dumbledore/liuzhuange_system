<template>
  <div class="my-publish-page">
    <div class="page-header">
      <div class="header-left">
        <h1 class="page-title">我的发布</h1>
        <p class="hint">你可以在此查看并彻底删除自己发布的书籍信息</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-secondary" @click="$router.push('/publish')">+ 继续发布</button>
        <button type="button" class="btn-secondary" @click="$router.push('/bookshelf')">我的书架</button>
      </div>
    </div>

    <div v-if="list.length" class="list">
      <div v-for="item in list" :key="item.publish_id" class="card glass-panel">
        <div class="cover">
          <img v-if="item.image_url" :src="getFullImageUrl(item.image_url)" alt="封面" />
          <div v-else class="placeholder">📖</div>
        </div>
        <div class="info">
          <div class="title-row">
            <h3 class="title" :title="item.book_name">{{ item.book_name }}</h3>
          </div>
          <div class="meta">{{ item.book_category }} · {{ conditionText(item.book_condition) }}</div>
          <div class="price">¥{{ item.price }}</div>
        </div>
        <div class="actions">
          <button type="button" class="btn-secondary btn-sm btn-link-box" @click="openDetail(item)">查看</button>
          <button type="button" class="btn-danger btn-sm" @click="deletePublish(item)">彻底删除</button>
        </div>
      </div>
    </div>

    <div v-else-if="!loading" class="empty">暂无发布信息</div>
    <div v-else class="loading">加载中...</div>

    <!-- 详情与修改弹窗 -->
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
            
            <div class="info-grid edit-grid">
              <div class="info-item">
                <span class="label">价格 (元)</span>
                <input v-if="isEditing" v-model.number="editForm.price" type="number" step="0.01" class="edit-input" />
                <span v-else class="value price">¥{{ selectedBook.price }}</span>
              </div>
              <div class="info-item">
                <span class="label">成色</span>
                <select v-if="isEditing" v-model="editForm.book_condition" class="edit-input">
                  <option :value="10">全新</option>
                  <option :value="9">九成新</option>
                  <option :value="8">八成新</option>
                  <option :value="7">七成新及以下</option>
                </select>
                <span v-else class="value">{{ conditionLabel(selectedBook.book_condition) }}</span>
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

            <div class="description-box full-width">
              <span class="label">书籍介绍</span>
              <textarea v-if="isEditing" v-model="editForm.description" class="edit-textarea" rows="4"></textarea>
              <p v-else class="desc">{{ selectedBook.description || '暂无描述' }}</p>
            </div>

            <div class="modal-actions">
              <template v-if="isEditing">
                <button class="btn-primary save-btn" @click="saveEdit" :disabled="saving">
                  {{ saving ? '保存中...' : '💾 保存修改' }}
                </button>
                <button class="btn-secondary cancel-btn" @click="isEditing = false">取消</button>
              </template>
              <template v-else>
                <button class="btn-primary edit-btn" @click="startEdit">
                  📝 修改信息
                </button>
                <button class="btn-danger delete-btn" @click="deletePublish(selectedBook)">
                  🗑 彻底删除
                </button>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { publish, BASE } from '../api'

const list = ref([])
const loading = ref(false)
const selectedBook = ref(null)
const isEditing = ref(false)
const saving = ref(false)
const editForm = reactive({
  price: 0,
  book_condition: 9,
  description: ''
})

const getFullImageUrl = (url) => url ? (url.startsWith('http') ? url : `${BASE || ''}${url}`) : ''

function conditionText(v) {
  const m = { 10: '全新', 9: '九成新', 8: '八成新' }
  return m[v] || '其他'
}

const conditionLabel = conditionText

async function load() {
  loading.value = true
  try {
    const data = await publish.myList()
    list.value = (data && data.list) ? data.list : []
  } catch (e) {
    alert(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function openDetail(item) {
  try {
    const data = await publish.get(item.publish_id)
    selectedBook.value = data
    isEditing.value = false
  } catch (e) {
    alert('获取详情失败')
  }
}

function startEdit() {
  editForm.price = selectedBook.value.price
  editForm.book_condition = selectedBook.value.book_condition
  editForm.description = selectedBook.value.description
  isEditing.value = true
}

async function saveEdit() {
  saving.value = true
  try {
    await publish.update(selectedBook.value.publish_id, editForm)
    alert('修改成功')
    isEditing.value = false
    // 重新获取详情和列表
    const data = await publish.get(selectedBook.value.publish_id)
    selectedBook.value = data
    await load()
  } catch (e) {
    alert(e.message || '修改失败')
  } finally {
    saving.value = false
  }
}

async function deletePublish(item) {
  if (!confirm(`确定彻底删除《${item.book_name}》？删除后不可恢复。`)) return
  try {
    await publish.remove(item.publish_id)
    selectedBook.value = null
    await load()
  } catch (e) {
    alert(e.message || '删除失败')
  }
}

onMounted(load)
</script>

<style scoped>
/* 详情弹窗样式 - 与市场对齐 */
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
  flex-shrink: 0;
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

.edit-grid {
  margin-bottom: 10px;
}

.description-box.full-width {
  grid-column: span 2;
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

.edit-input {
  width: 100%;
  padding: 8px;
  border: 1px solid var(--primary-color);
  border-radius: 8px;
  font-size: 14px;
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
}

.edit-textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid var(--primary-color);
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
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
  border: none;
}

.edit-btn, .save-btn {
  background: var(--primary-color);
  color: #fff;
}

.delete-btn {
  background: rgba(239, 68, 68, 0.1);
  color: #b91c1c;
  border: 1px solid rgba(239, 68, 68, 0.2) !important;
}

.cancel-btn {
  background: #f3f4f6;
  color: #4b5563;
}

@media (max-width: 768px) {
  .modal-main { flex-direction: column; }
  .modal-cover { width: 100%; height: 200px; }
  .modal-info { padding: 20px; }
}

.my-publish-page { padding: 1.5rem; max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.2rem; }
.page-title { margin: 0; font-size: 1.6rem; font-weight: 900; color: var(--primary-dark); }
.hint { margin: 0.4rem 0 0; color: var(--text-soft); }
.header-actions { display: flex; gap: 0.6rem; }

.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 1rem; }
.card { display: flex; gap: 1rem; align-items: stretch; padding: 1rem; border-radius: 18px; }
.cover { width: 90px; height: 120px; border-radius: 12px; overflow: hidden; background: rgba(0,0,0,0.05); flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.placeholder { font-size: 34px; opacity: 0.8; }

.info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.4rem; }
.title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; }
.title { margin: 0; font-size: 1rem; font-weight: 900; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.meta { font-size: 0.85rem; color: var(--text-soft); }
.price { font-size: 1.1rem; font-weight: 900; color: #f59e0b; }

.actions { display: flex; flex-direction: column; gap: 0.6rem; align-items: flex-end; justify-content: center; }
.btn-sm { padding: 0.45rem 0.8rem; border-radius: 10px; font-weight: 800; }
.btn-link-box { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
.btn-secondary { background: rgba(255,255,255,0.4); border: 1px solid rgba(47, 179, 125, 0.2); }
.btn-danger { background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.35); color: #b91c1c; }

.empty, .loading { color: var(--text-soft); text-align: center; padding: 3rem; background: rgba(255,255,255,0.3); border-radius: 20px; border: 1px dashed rgba(47, 179, 125, 0.3); }
</style>
