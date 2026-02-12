<template>
  <div v-if="visible" class="modal-overlay">
    <div class="modal-card animate-pop">
      <div class="modal-header">
        <h2>让我更了解你</h2>
        <p>为了给您提供更精准的图书推荐，请填写以下信息</p>
      </div>
      
      <form @submit.prevent="submitPortrait" class="modal-body">
        <div class="form-grid">
          <div class="form-item">
            <label>性别</label>
            <select v-model="form.gender" required>
              <option :value="0">未知</option>
              <option :value="1">男</option>
              <option :value="2">女</option>
            </select>
          </div>
          
          <div class="form-item">
            <label>年龄</label>
            <input type="number" v-model.number="form.age" placeholder="您的年龄" required min="1" max="120" />
          </div>

          <div class="form-item">
            <label>学历</label>
            <select v-model="form.education" required>
              <option value="小学">小学</option>
              <option value="初中">初中</option>
              <option value="高中">高中</option>
              <option value="大专">大专</option>
              <option value="本科">本科</option>
              <option value="硕士">硕士</option>
              <option value="博士">博士</option>
            </select>
          </div>

          <div class="form-item">
            <label>职业</label>
            <input type="text" v-model="form.profession" placeholder="如：学生、程序员" required />
          </div>

          <div class="form-item">
            <label>专业</label>
            <input type="text" v-model="form.major" placeholder="您的在读/所学专业" required />
          </div>
        </div>

        <div class="form-item full-width">
          <label>兴趣书籍类型（多选）</label>
          <div class="tag-group">
            <span 
              v-for="tag in availableTags" 
              :key="tag" 
              :class="['tag', selectedTags.includes(tag) ? 'active' : '']"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </span>
          </div>
        </div>

        <div class="modal-footer">
          <button type="submit" class="btn-submit" :disabled="submitting">
            {{ submitting ? '保存中...' : '开启阅读之旅' }}
          </button>
          <button type="button" class="btn-skip" @click="emit('skip')">
            暂时跳过
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { portrait } from '../api'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['success', 'skip'])

const submitting = ref(false)
const availableTags = ['文学', '艺术', '教育', '计算机', '历史', '哲学', '心理学', '经济', '管理', '科幻', '悬疑', '传记']
const selectedTags = ref([])

const form = reactive({
  gender: 0,
  age: null,
  education: '本科',
  profession: '',
  major: '',
  interest_book_types: ''
})

function toggleTag(tag) {
  const index = selectedTags.value.indexOf(tag)
  if (index > -1) {
    selectedTags.value.splice(index, 1)
  } else {
    selectedTags.value.push(tag)
  }
  form.interest_book_types = selectedTags.value.join(',')
}

async function submitPortrait() {
  if (selectedTags.value.length === 0) {
    alert('请选择至少一个感兴趣的书籍类型')
    return
  }
  
  submitting.value = true
  try {
    await portrait.save(form)
    const userStr = localStorage.getItem('user')
    if (userStr) {
      const user = JSON.parse(userStr)
      user.needsPortrait = false
      localStorage.setItem('user', JSON.stringify(user))
    }
    emit('success')
  } catch (e) {
    alert('保存失败: ' + (e.message || '未知错误'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(8px);
  z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 20px;
}
.modal-card {
  background: #fff; width: 100%; max-width: 550px; border-radius: 24px; padding: 30px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);
}
.modal-header { text-align: center; margin-bottom: 25px; }
.modal-header h2 { color: #2c3e50; margin-bottom: 8px; font-weight: 900; }
.modal-header p { color: #7f8c8d; font-size: 0.9rem; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
.form-item { display: flex; flex-direction: column; gap: 8px; margin-bottom: 15px; }
.form-item label { font-size: 0.85rem; font-weight: bold; color: #34495e; }
.form-item input, .form-item select { padding: 10px; border: 1.5px solid #ecf0f1; border-radius: 8px; font-size: 0.95rem; }
.full-width { grid-column: span 2; }
.tag-group { display: flex; flex-wrap: wrap; gap: 8px; }
.tag { padding: 6px 14px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 20px; cursor: pointer; font-size: 0.85rem; transition: 0.2s; }
.tag.active { background: var(--primary-color, #2fb37d); color: #fff; border-color: var(--primary-color, #2fb37d); }
.modal-footer { margin-top: 30px; display: flex; flex-direction: column; gap: 12px; }
.btn-submit { width: 100%; padding: 12px; background: var(--primary-color, #2fb37d); color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: bold; cursor: pointer; }
.btn-skip { width: 100%; padding: 10px; background: transparent; color: #95a5a6; border: none; font-size: 0.9rem; cursor: pointer; text-decoration: underline; }
.animate-pop { animation: pop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
@keyframes pop { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
</style>
