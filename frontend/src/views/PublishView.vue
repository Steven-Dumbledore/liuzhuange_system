<template>
  <div class="publish-page">
    <div class="page-header slide-in-top">
      <h1 class="page-title">发布书籍</h1>
      <div class="hint-container">
      <p class="hint">书的名称、价格、类别为必填；ISBN、作者、出版社、定位等选填。</p>
        <button type="button" class="btn-text-link" @click="$router.push('/my-publish')">我的发布 &raquo;</button>
      </div>
    </div>

    <form class="form glass-panel animate-pop" @submit.prevent="submit">
      <div class="publish-grid">
        <!-- 左列：图片上传与预览 -->
        <div class="grid-left">
          <label class="form-label">书籍封面</label>
          <div class="image-upload-zone" @click="$refs.fileInput.click()">
            <img v-if="previewUrl" :src="previewUrl" class="preview-img" />
            <div v-else class="upload-placeholder">
              <span class="plus">+</span>
              <p>点击上传封面图</p>
            </div>
            <input 
              type="file" 
              ref="fileInput" 
              hidden 
              accept="image/*" 
              @change="handleFileChange" 
            />
          </div>
          <p class="upload-hint">支持 jpg, png 格式，建议尺寸 3:4</p>
        </div>

        <!-- 右列：表单信息 -->
        <div class="grid-right">
          <div class="form-row">
            <div class="form-group full-width">
              <label>书籍名称 *</label>
              <input v-model="form.book_name" type="text" class="glass-input" placeholder="请输入书名" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>书籍类别 *</label>
              <input v-model="form.book_category" type="text" class="glass-input" placeholder="如：文学、科技" required />
            </div>
            <div class="form-group">
              <label>价格 (元) *</label>
              <input v-model.number="form.price" type="number" step="0.01" class="glass-input" placeholder="0.00" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>成色 *</label>
              <select v-model="form.book_condition" class="glass-input" required>
                <option :value="10">全新</option>
                <option :value="9">九成新</option>
                <option :value="8">八成新</option>
                <option :value="7">七成新及以下</option>
              </select>
            </div>
            <div class="form-group">
              <label>ISBN</label>
              <input v-model="form.isbn" type="text" class="glass-input" placeholder="选填" />
            </div>
          </div>

          <div class="form-group">
            <label>位置/定位</label>
            <input v-model="form.location" type="text" class="glass-input" placeholder="点击定位获取当前位置" />
          </div>

          <div class="form-group">
            <label>详细描述</label>
            <textarea v-model="form.description" class="glass-input" placeholder="描述一下书籍的详细情况..." rows="3"></textarea>
          </div>
        </div>
      </div>

      <div class="actions">
        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? '发布中...' : '立即发布' }}
        </button>
        <button type="button" class="btn-secondary" @click="$router.push('/market')">取消</button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { publish, common } from '../api'

const router = useRouter()
const fileInput = ref(null)
const previewUrl = ref('')
const loading = ref(false)

const form = reactive({
  publish_type: 0,
  book_name: '',
  book_category: '',
  book_condition: 9,
  price: '',
  image_url: '',
  isbn: '',
  location: '',
  description: ''
})

async function handleFileChange(e) {
  const file = e.target.files[0]
  if (!file) return
  
  // 本地预览
  previewUrl.value = URL.createObjectURL(file)
  
  // 上传服务器
  try {
    const res = await common.upload(file)
    if (res.code === 0) {
      form.image_url = res.data.url
    } else {
      alert('图片上传失败')
    }
  } catch (err) {
    alert('网络错误，图片上传失败')
  }
}

async function submit() {
  loading.value = true
  try {
    await publish.create(form)
    alert('发布成功！')
    router.push('/market')
  } catch (e) {
    alert(e.message || '发布失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.publish-page { padding: 0; max-width: 900px; margin: 0 auto; }

.page-header { text-align: center; margin-bottom: 2rem; }
.page-title { font-size: 2rem; font-weight: 900; color: var(--primary-dark); }
.hint { color: var(--text-soft); font-size: 0.95rem; }

.form { padding: 2.5rem; border-radius: 28px; }

.publish-grid {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 3rem;
}

.form-label { font-weight: 800; color: var(--text-main); margin-bottom: 0.8rem; display: block; }

/* 左侧上传区 */
.image-upload-zone {
  width: 100%;
  aspect-ratio: 3/4;
  background: rgba(255, 255, 255, 0.4);
  border: 2px dashed rgba(47, 179, 125, 0.3);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
  transition: 0.3s;
}
.image-upload-zone:hover {
  background: rgba(255, 255, 255, 0.6);
  border-color: var(--primary-color);
}
.preview-img { width: 100%; height: 100%; object-fit: cover; }
.upload-placeholder { text-align: center; color: var(--text-soft); }
.plus { font-size: 2.5rem; display: block; margin-bottom: 0.5rem; }
.upload-hint { font-size: 12px; color: var(--text-soft); margin-top: 0.8rem; text-align: center; }

/* 右侧表单区 */
.grid-right { display: flex; flex-direction: column; gap: 1.2rem; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; }
.form-group { display: flex; flex-direction: column; gap: 0.5rem; }
.form-group label { font-size: 0.9rem; font-weight: 700; color: var(--text-main); }

.glass-input {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(47, 179, 125, 0.2);
  border-radius: 12px;
  padding: 0.7rem 1rem;
  color: var(--text-main);
  outline: none;
  transition: 0.3s;
}
.glass-input:focus {
  background: #fff;
  border-color: var(--primary-color);
  box-shadow: 0 0 15px rgba(47, 179, 125, 0.1);
}

.actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 2.5rem;
}
.btn-primary { padding: 0.8rem 3rem; font-size: 1rem; font-weight: 800; border-radius: 99px; }
.btn-secondary { background: transparent; color: var(--text-soft); font-weight: 700; }

@media (max-width: 768px) {
  .publish-grid { grid-template-columns: 1fr; gap: 2rem; }
  .image-upload-zone { max-width: 200px; margin: 0 auto; }
}
</style>
