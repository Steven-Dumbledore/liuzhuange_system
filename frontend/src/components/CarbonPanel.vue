<template>
  <div class="carbon-panel glass-panel">
    <div class="panel-header">
      <span class="bar"></span>
      <div class="header-text">
        <h3 class="title">绿色减碳数据</h3>
        <p class="subtitle">全国 · 实时监测</p>
      </div>
    </div>

    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-icon">🌲</div>
        <div class="stat-info">
          <span class="stat-label">挽救树木</span>
          <div class="stat-value">
            <span class="num">{{ formatInt(stats.save_trees) }}</span>
            <span class="unit">棵</span>
          </div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">📉</div>
        <div class="stat-info">
          <span class="stat-label">减少碳排放</span>
          <div class="stat-value">
            <span class="num">{{ formatFloat(stats.reduce_carbon) }}</span>
            <span class="unit">kg</span>
          </div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">💰</div>
        <div class="stat-info">
          <span class="stat-label">节约金额</span>
          <div class="stat-value">
            <span class="num">{{ formatFloat(stats.save_money) }}</span>
            <span class="unit">元</span>
          </div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">📦</div>
        <div class="stat-info">
          <span class="stat-label">累计流转书籍</span>
          <div class="stat-value">
            <span class="num">{{ formatInt(stats.total_books) }}</span>
            <span class="unit">本</span>
          </div>
        </div>
      </div>
    </div>

    <div class="divider"></div>

    <div class="dynamic-feed">
      <h4 class="feed-title">全国 · 流转动态</h4>
      <div class="feed-list">
        <div v-for="(item, idx) in feed" :key="idx" class="feed-item">
          <span class="time">{{ item.time }}</span>
          <span class="text">{{ item.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { carbon } from '../api'

const stats = ref({ save_trees: 0, reduce_carbon: 0, save_money: 0, total_books: 0 })
const feed = ref([
  { time: '10:30', text: '上海 → 北京 发起跨区域流转' },
  { time: '10:15', text: '广州用户上架《深入理解计算机系统》' },
  { time: '09:58', text: '全国减碳总量突破 150 kg' },
  { time: '09:40', text: '杭州新增环保书籍分类标签' },
])

function formatInt(n) {
  const num = Number(n ?? 0)
  return Math.round(num).toLocaleString('zh-CN')
}

function formatFloat(n) {
  const num = Number(n ?? 0)
  return (Math.round(num * 10) / 10).toLocaleString('zh-CN')
}

onMounted(async () => {
  try {
    const { data } = await carbon.stats()
    stats.value = data || stats.value
  } catch (_) {}
})
</script>

<style scoped>
.carbon-panel {
  height: 100%;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  gap: 0.8rem;
  align-items: center;
  margin-bottom: 1.5rem;
}

.bar {
  width: 4px;
  height: 32px;
  background: linear-gradient(180deg, var(--primary-color), var(--primary-light));
  border-radius: 2px;
}

.title {
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--primary-dark);
  margin: 0;
}

.subtitle {
  font-size: 0.8rem;
  color: var(--text-soft);
  margin: 0.2rem 0 0;
}

.stats-cards {
  display: grid;
  gap: 1rem;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateX(5px);
  background: rgba(255, 255, 255, 0.8);
  border-color: var(--primary-light);
}

.stat-icon {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  background: rgba(47, 179, 125, 0.1);
  border-radius: 12px;
}

.stat-label {
  display: block;
  font-size: 0.85rem;
  color: var(--text-soft);
  margin-bottom: 0.2rem;
}

.num {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--text-main);
}

.unit {
  font-size: 0.8rem;
  color: var(--text-soft);
  margin-left: 0.3rem;
}

.divider {
  margin: 1.5rem 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(47, 179, 125, 0.2), transparent);
}

.feed-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--primary-dark);
  margin: 0 0 1rem;
}

.feed-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.feed-item {
  display: flex;
  gap: 0.8rem;
  font-size: 0.85rem;
}

.time {
  color: var(--primary-color);
  font-weight: 700;
  min-width: 45px;
}

.text {
  color: var(--text-soft);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
