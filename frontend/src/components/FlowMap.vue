<template>
  <div class="flow-map-wrap">
    <div ref="mapEl" class="map-container"></div>
    <div v-if="!amapKey" class="map-placeholder">
      <p>请配置高德地图 Key 以显示实景地图与飞线</p>
      <p class="hint">在 .env 或 .env.development 中设置 VITE_AMAP_KEY=您的key</p>
      <div class="simple-china">
        <svg viewBox="0 0 400 400" class="china-svg">
          <path fill="none" stroke="currentColor" stroke-width="1.5" d="M200 50 L380 120 L350 200 L200 350 L80 280 L50 150 Z" opacity="0.6"/>
          <template v-for="(line, i) in trackLines" :key="i">
            <line :x1="line.x1" :y1="line.y1" :x2="line.x2" :y2="line.y2" stroke="#4caf50" stroke-width="1" opacity="0.8" class="fly-line"/>
          </template>
        </svg>
      </div>
      <p class="track-hint">已加载 {{ trackList.length }} 条交易轨迹（示意）</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { track } from '../api'

const mapEl = ref(null)
const amapKey = ref(import.meta.env.VITE_AMAP_KEY || '')
const trackList = ref([])
const trackLines = ref([])

function projectTrack(t) {
  const coords = t?.coords
  const start = coords?.[0]
  const end = coords?.[1]
  const x1 = 100 + (Number(start?.[0]) || 0) / 180 * 150 + 150
  const y1 = 200 - (Number(start?.[1]) || 0) / 90 * 100
  const x2 = 100 + (Number(end?.[0]) || 0) / 180 * 150 + 150
  const y2 = 200 - (Number(end?.[1]) || 0) / 90 * 100
  return { x1, y1, x2, y2 }
}

onMounted(async () => {
  try {
    const { data } = await track.list({ level: 'country' })
    trackList.value = data.list || []
    trackLines.value = trackList.value.map(projectTrack)
  } catch (_) {}

  if (amapKey.value && mapEl.value) {
    loadAMap()
  }
})

function loadAMap() {
  if (!window.AMap) {
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${amapKey.value}`
    script.onload = () => initAMap()
    document.head.appendChild(script)
  } else {
    initAMap()
  }
}

function initAMap() {
  if (!mapEl.value || !window.AMap) return
  const map = new window.AMap.Map(mapEl.value, {
    zoom: 4,
    center: [105, 36],
    viewMode: '3D',
  })
  trackList.value.forEach((t) => {
    const path = t?.coords
    if (path && path[0] && path[1]) {
      new window.AMap.Polyline({
        map,
        path,
        strokeColor: '#4caf50',
        strokeWeight: 2,
        strokeOpacity: 0.8,
      })
    }
  })
}
</script>

<style scoped>
.flow-map-wrap { width: 100%; height: 100%; min-height: 320px; position: relative; background: #0d1b2a; border-radius: 8px; overflow: hidden; }
.map-container { width: 100%; height: 100%; min-height: 320px; }
.map-placeholder { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #8b9dc3; padding: 1rem; text-align: center; }
.map-placeholder p { margin: 0.25rem 0; }
.map-placeholder .hint { font-size: 0.8rem; opacity: 0.8; }
.simple-china { width: 200px; height: 200px; margin: 1rem 0; }
.china-svg { width: 100%; height: 100%; color: #4caf50; }
.fly-line { animation: fly 2s ease-in-out infinite; }
@keyframes fly { 0%,100% { opacity: 0.3; } 50% { opacity: 1; } }
.track-hint { font-size: 0.85rem; }
</style>
