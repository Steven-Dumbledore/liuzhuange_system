<template>
  <div class="message-page">
    <div class="page-header">
      <h1 class="page-title">消息中心</h1>
      <p class="hint">与卖家或买家进行实时沟通</p>
    </div>

    <div class="layout glass-panel">
      <aside class="conversations">
        <h3 class="side-title">会话列表</h3>
        <div v-if="conversations.length" class="conv-list">
          <div v-for="c in conversations" :key="c.user_id" :class="['conv-item', { active: targetUserId === c.user_id }]">
            <button type="button" class="conv-btn" @click="targetUserId = c.user_id; loadMessages()">
            <span class="conv-name">{{ c.nickname }}</span>
            <span v-if="c.unread > 0" class="unread-badge">{{ c.unread }}</span>
          </button>
            <button type="button" class="conv-del" title="删除会话" @click.stop="deleteConv(c)">🗑</button>
          </div>
        </div>
        <p v-else class="empty">暂无会话</p>
      </aside>

      <section class="chat">
        <template v-if="targetUserId">
          <div class="messages-container" ref="msgEl">
            <div v-for="m in messages" :key="m.msg_id" :class="['msg-wrapper', m.send_user_id === myId ? 'sent' : 'received']">
              <div class="msg-bubble">
                <span class="content">{{ m.msg_content }}</span>
                <span class="time">{{ formatTime(m.create_time) }}</span>
                <span v-if="m.send_user_id === myId" class="read-receipt">{{ m.is_read ? '已读' : '未读' }}</span>
              </div>
            </div>
          </div>
          <form class="send-form" @submit.prevent="send">
            <input v-model="inputContent" type="text" placeholder="输入消息..." required />
            <button type="submit" class="btn-primary">发送</button>
          </form>
        </template>
        <div v-else class="chat-placeholder">
          <div class="placeholder-icon">💬</div>
          <p>选择左侧会话或从书籍/订单中发起沟通</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { message as msgApi } from '../api'

const route = useRoute()
const myId = ref(null)
const conversations = ref([])
const targetUserId = ref(null)
const messages = ref([])
const inputContent = ref('')
const msgEl = ref(null)
const loading = ref(false)

function formatTime(t) {
  if (!t) return ''
  const d = new Date(t)
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/**
 * 核心逻辑：根据路由参数锁定聊天目标
 */
const syncTargetFromRoute = () => {
  const queryId = route.query.userId ? Number(route.query.userId) : null
  const queryNickname = route.query.nickname
  
  if (queryId) {
    targetUserId.value = queryId
    // 如果该用户不在当前会话列表中，手动注入一个临时项以确保 UI 展示
    const exists = conversations.value.some(c => c.user_id === queryId)
    if (!exists) {
      conversations.value.unshift({ 
        user_id: queryId, 
        nickname: queryNickname || '新会话', 
        unread: 0 
      })
    }
  }
}

async function loadConversations() {
  try {
    const data = await msgApi.list({ pageSize: 50 })
    const list = data?.list || []
    const seen = new Map()
    
    list.forEach((m) => {
      const otherId = m.send_user_id === myId.value ? m.receive_user_id : m.send_user_id
      const nickname = m.send_user_id === myId.value ? m.receive_nickname : m.send_nickname
      if (!seen.has(otherId)) seen.set(otherId, { user_id: otherId, nickname, unread: 0 })
      if (m.receive_user_id === myId.value && !m.is_read) seen.get(otherId).unread++
    })
    
    conversations.value = Array.from(seen.values())
    // 加载列表后，同步路由状态
    syncTargetFromRoute()
  } catch (err) {
    console.error('加载会话失败:', err)
  }
}

async function loadMessages() {
  if (!targetUserId.value) return
  loading.value = true
  try {
    // 标记已读
    await msgApi.markConversationRead(targetUserId.value).catch(() => {})
    // 阅读消息后刷新全局未读数
    if (window.refreshUnreadCount) window.refreshUnreadCount()

    const data = await msgApi.list({ targetUserId: targetUserId.value, pageSize: 100 })
    messages.value = (data?.list || []).reverse()

    // 局部更新侧边栏未读状态
    const conv = conversations.value.find(c => c.user_id === targetUserId.value)
    if (conv) conv.unread = 0

    nextTick(() => { if (msgEl.value) msgEl.value.scrollTop = msgEl.value.scrollHeight })
  } catch (err) {
    console.error('加载消息失败:', err)
  } finally {
    loading.value = false
  }
}

async function send() {
  if (!inputContent.value.trim() || !targetUserId.value) return
  try {
    await msgApi.send({ receive_user_id: targetUserId.value, msg_content: inputContent.value.trim() })
    inputContent.value = ''
    await loadMessages()
    // 重新加载会话列表以确保会话排序（置顶）
    loadConversations()
  } catch (e) {
    alert(e.message || '发送失败')
  }
}

async function deleteConv(c) {
  if (!confirm(`确定删除与「${c.nickname}」的会话？`)) return
  try {
    await msgApi.deleteConversation(c.user_id)
    if (targetUserId.value === c.user_id) {
      targetUserId.value = null
      messages.value = []
    }
    await loadConversations()
  } catch (e) {
    alert(e.message || '删除失败')
  }
}

onMounted(async () => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || '{}')
    myId.value = u.user_id
  } catch (_) {}
  await loadConversations()
})

// 监听路由参数变化，实现精准的“点击联系”跳转切换
watch(() => route.query.userId, () => {
  syncTargetFromRoute()
})

// 当目标用户 ID 改变时，直接加载消息
watch(targetUserId, (newId) => {
  if (newId) loadMessages()
})
</script>

<style scoped>
.message-page {
  padding: 0;
  height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
}

.page-header {
  margin-bottom: 1.2rem;
  flex-shrink: 0;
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

.layout {
  flex: 1;
  display: grid;
  grid-template-columns: 260px 1fr;
  overflow: hidden;
  border-radius: 24px;
}

.conversations {
  border-right: 1px solid rgba(47, 179, 125, 0.1);
  padding: 1.2rem;
  overflow-y: auto;
  background: rgba(255, 255, 255, 0.2);
}

.side-title {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 800;
  color: var(--primary-dark);
}

.conv-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.conv-item {
  display: grid;
  grid-template-columns: 1fr 34px;
  gap: 8px;
  align-items: center;
}

.conv-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.8rem 1rem;
  background: transparent;
  color: var(--text-main);
  border-radius: 12px;
  transition: all 0.3s ease;
  font-weight: 600;
}

.conv-del {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid rgba(47, 179, 125, 0.15);
  background: rgba(255, 255, 255, 0.35);
  cursor: pointer;
}

.conv-del:hover {
  background: rgba(255, 255, 255, 0.6);
}

.conv-item:hover .conv-btn {
  background: rgba(255, 255, 255, 0.4);
}

.conv-item.active .conv-btn {
  background: var(--primary-color);
  color: white;
  box-shadow: 0 4px 12px rgba(47, 179, 125, 0.2);
}

.unread-badge {
  background: #ff7e67;
  color: white;
  font-size: 0.75rem;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  min-width: 1.2rem;
  text-align: center;
}

.chat {
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.1);
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.msg-wrapper {
  display: flex;
  flex-direction: column;
}

.msg-wrapper.sent { align-self: flex-end; }
.msg-wrapper.received { align-self: flex-start; }

.msg-bubble {
  padding: 0.8rem 1.2rem;
  border-radius: 18px;
  max-width: 80%;
  position: relative;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}

.sent .msg-bubble {
  background: var(--primary-color);
  color: white;
  border-bottom-right-radius: 4px;
}

.received .msg-bubble {
  background: white;
  color: var(--text-main);
  border-bottom-left-radius: 4px;
}

.msg-bubble .content {
  display: block;
  line-height: 1.5;
  font-weight: 500;
}

.msg-bubble .time {
  font-size: 0.7rem;
  opacity: 0.7;
  display: block;
  margin-top: 0.4rem;
  text-align: right;
}

.read-receipt {
  font-size: 0.7rem;
  opacity: 0.75;
  display: block;
  margin-top: 0.2rem;
  text-align: right;
}

.send-form {
  padding: 1.2rem;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  gap: 0.8rem;
  border-top: 1px solid rgba(47, 179, 125, 0.1);
}

.send-form input {
  flex: 1;
}

.chat-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-soft);
  gap: 1rem;
}

.placeholder-icon {
  font-size: 4rem;
  opacity: 0.2;
}

.empty {
  color: var(--text-soft);
  font-size: 0.9rem;
  text-align: center;
  margin-top: 2rem;
}

@media (max-width: 768px) {
  .layout { grid-template-columns: 1fr; }
  .conversations { display: none; } /* 简写：移动端隐藏侧边栏 */
}
</style>
