<template>
  <div class="stats-panel">
    <div class="panel-title">
      <span class="bar"></span>
      <span>图书流转概况</span>
    </div>

    <div class="kpi">
      <div class="kpi-label">累计流转书籍</div>
      <div class="kpi-value">
        <span class="num">{{ formatInt(carbonStats.total_books) }}</span>
        <span class="unit">册</span>
      </div>
    </div>

    <div class="divider"></div>

    <div class="sub-title">环保热门分类</div>
    <div class="category-tags">
      <div v-for="cat in overviewData.categoryHot" :key="cat.name" class="tag">
        {{ cat.name }} <span class="tag-val">{{ cat.value }}</span>
      </div>
      <div v-if="!overviewData.categoryHot.length" class="empty-hint">暂无成交分类数据</div>
    </div>

    <div class="divider"></div>

    <div class="sub-title">书籍新旧比例</div>
    <div class="donut">
      <div class="ring" :style="donutStyle"></div>
      <div class="donut-legend">
        <div v-for="(item, idx) in overviewData.conditionRatio" :key="item.name" class="lg">
          <span class="dot" :style="{ background: colors[idx % colors.length] }"></span>
          <span>{{ item.name }}</span>
          <span class="pct">{{ getPercent(item.value) }}%</span>
        </div>
        <div v-if="!overviewData.conditionRatio.length" class="empty-hint">暂无比例数据</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { carbon, stats } from '../api'

const carbonStats = ref({ total_books: 0 })
const overviewData = ref({
  categoryHot: [],
  conditionRatio: []
})

const colors = ['#3ddc97', '#5b8cff', '#ffdb6e', '#ff7e67']

const totalConditionCount = computed(() => {
  return overviewData.value.conditionRatio.reduce((sum, item) => sum + item.value, 0)
})

const donutStyle = computed(() => {
  if (totalConditionCount.value === 0) return {}
  let current = 0
  const sections = overviewData.value.conditionRatio.map((item, idx) => {
    const start = current
    const pct = (item.value / totalConditionCount.value) * 100
    current += pct
    return `${colors[idx % colors.length]} ${start}% ${current}%`
  })
  return {
    background: `conic-gradient(${sections.join(', ')})`
  }
})

function getPercent(val) {
  if (totalConditionCount.value === 0) return 0
  return Math.round((val / totalConditionCount.value) * 100)
}

function formatInt(n) {
  const num = Number(n ?? 0)
  return Math.round(num).toLocaleString('zh-CN')
}

onMounted(async () => {
  try {
    const [cRes, sRes] = await Promise.all([
      carbon.stats(),
      stats.overview()
    ])
    carbonStats.value = cRes.data || carbonStats.value
    overviewData.value = sRes.data || overviewData.value
  } catch (_) {}
})
</script>

<style scoped>
.stats-panel {
  height: 100%;
  background: rgba(9, 20, 28, 0.78);
  border: 1px solid rgba(79, 255, 191, 0.12);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  border-radius: 14px;
  padding: 1.2rem;
  color: #d7fff0;
  backdrop-filter: blur(10px);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.panel-title .bar {
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: linear-gradient(180deg, #55ffb0 0%, #1aa3ff 100%);
}

.kpi {
  margin-top: 1.2rem;
  padding: 1rem;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(33, 255, 163, 0.14) 0%, rgba(0, 0, 0, 0) 100%);
  border: 1px solid rgba(79, 255, 191, 0.12);
}

.kpi-label {
  font-size: 0.85rem;
  color: rgba(215, 255, 240, 0.75);
}

.kpi-value {
  margin-top: 0.4rem;
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
}

.kpi-value .num {
  font-size: 2.2rem;
  font-weight: 800;
  color: #ffdb6e;
  text-shadow: 0 0 15px rgba(255, 219, 110, 0.3);
}

.kpi-value .unit {
  font-size: 0.9rem;
  opacity: 0.85;
}

.sub-title {
  margin-bottom: 0.8rem;
  font-size: 0.9rem;
  color: rgba(215, 255, 240, 0.9);
  font-weight: 600;
}

.divider {
  margin: 1.2rem 0;
  height: 1px;
  background: linear-gradient(90deg, rgba(79, 255, 191, 0) 0%, rgba(79, 255, 191, 0.2) 50%, rgba(79, 255, 191, 0) 100%);
}

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.tag {
  padding: 0.3rem 0.6rem;
  background: rgba(79, 255, 191, 0.08);
  border: 1px solid rgba(79, 255, 191, 0.15);
  border-radius: 4px;
  font-size: 0.8rem;
  color: #55ffb0;
}

.tag-val {
  margin-left: 0.3rem;
  opacity: 0.6;
}

.donut {
  display: flex;
  gap: 1.2rem;
  align-items: center;
}

.ring {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 10px rgba(9, 20, 28, 0.9);
  border: 1px solid rgba(79, 255, 191, 0.12);
}

.donut-legend {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 0.85rem;
}

.lg {
  display: grid;
  grid-template-columns: 10px 1fr auto;
  gap: 0.6rem;
  align-items: center;
  color: rgba(215, 255, 240, 0.85);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.pct { color: rgba(215, 255, 240, 0.6); }

.empty-hint {
  font-size: 0.8rem;
  color: rgba(215, 255, 240, 0.4);
  padding: 0.5rem 0;
}
</style>
