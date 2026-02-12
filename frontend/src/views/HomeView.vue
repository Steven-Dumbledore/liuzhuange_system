<template>
  <div class="lg-app" :style="dynamicBgStyle">
    <div class="forest-overlay"></div>

    

    <main class="container">
      <!-- 三栏大屏布局 -->
      <section class="dashboard-grid">
        <!-- 左侧：绿色减碳数据 -->
        <aside class="glass-panel left-panel slide-in-left">
          <div class="panel-header green-border">
            <h3>🌳 绿色减碳数据</h3>
            <div class="region-badge">
              <span class="dot"></span> {{ displayRegion }} · 实时监测
            </div>
          </div>
          
          <div class="stat-list">
            <div class="stat-item" v-for="(item, idx) in currentStats.green" :key="idx">
              <div class="stat-icon">{{ item.icon }}</div>
              <div class="stat-content">
                <div class="stat-label">{{ item.label }}</div>
                <div class="stat-value">
                  {{ item.value }} <span class="unit">{{ item.unit }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="history-box">
            <h4>📊 {{ displayRegion }} 流转动态</h4>
            <div class="log-scroller">
              <div class="log-row" v-for="(log, i) in currentStats.logs" :key="i">
                <span class="time">{{ log.time }}</span>
                <span class="msg">{{ log.msg }}</span>
              </div>
            </div>
          </div>
        </aside>

        <!-- 中间：地图板块 -->
        <section class="map-container fade-in">
          <!-- 地图控制栏 -->
          <div class="map-controls">
            <button v-if="mapLevel !== 'country'" class="back-btn" @click="backToParentMap">
              ↩ 返回{{ mapLevel === 'city' ? '省级' : '全国' }}视图
            </button>
            <span v-if="mapLevel !== 'country'" class="lock-tag">
              当前: {{ currentProvince }}{{ currentCity ? ' > ' + currentCity : '' }}
            </span>
          </div>
          
          <!-- 地图图例 -->
          <div class="map-legend">
            <template v-if="mapLevel !== 'city'">
              <div class="legend-item"><span class="legend-color" style="background: #10b981;"></span><span class="legend-text">转运起点</span></div>
              <div class="legend-item"><span class="legend-color" style="background: #fbbf24;"></span><span class="legend-text">转运终点</span></div>
              <div class="legend-item"><span class="legend-color" style="background: linear-gradient(to right, #34d399, #fcd34d);"></span><span class="legend-text">实时转运路线</span></div>
            </template>
            <template v-else>
              <div class="legend-item"><span class="legend-color sell"></span><span class="legend-text">📚 出售信息</span></div>
              <div class="legend-item"><span class="legend-color buy"></span><span class="legend-text">🔍 求购信息</span></div>
            </template>
          </div>
          
          <!-- 地图画布 -->
          <div id="china-map-chart" class="chart-canvas" v-show="mapLevel !== 'city'"></div>
          <div id="city-map-container" class="chart-canvas" v-show="mapLevel === 'city'"></div>
          
          <!-- 底部交互提示 -->
          <div class="map-footer-text">
            {{ mapLevel === 'country' ? '交互提示：鼠标悬停预览 · 点击进入省级地图 · 实时展示书籍流转路线' : 
               mapLevel === 'province' ? '交互提示：点击进入市级地图查看详细图书信息' : 
               '交互提示：点击标记查看图书详情 · 使用筛选器查看不同类型信息' }}
          </div>
        </section>

        <!-- 右侧：图书流转概况 -->
        <aside class="glass-panel right-panel slide-in-right">
          <div class="panel-header orange-border">
            <h3>📚 图书流转概况</h3>
            <div class="region-badge orange">
              <span class="dot"></span> {{ displayRegion }} · 库存分析
            </div>
          </div>

          <div class="book-stat-box">
            <div class="stat-big-row">
              <label>区域流转总量</label>
              <div class="big-num">{{ currentStats.book.total }} <small>册</small></div>
            </div>
            
            <div class="stat-charts-row">
              <label>环保热门分类</label>
              <div class="tags-cloud">
                <button
                  v-for="(c, t) in realOverviewData.categoryHot"
                  :key="c.name + '-' + t"
                  type="button"
                  :class="['tag-pill', `t-${t%4}`]"
                >
                  <span class="tag-name">{{ c.name }}</span>
                  <span class="tag-count">{{ c.value }}</span>
                </button>
              </div>
            </div>

            <div class="stat-charts-row">
              <label>书籍新旧比例</label>
              <div id="pie-chart" class="mini-chart"></div>
            </div>
            

          </div>
        </aside>
      </section>

      <!-- 最下方：智能推荐板块 -->
      <section class="recommend-section">
        <div class="section-title">
          <h3>✨ 智能推荐书单</h3>
        </div>
        <div class="book-grid" v-if="recommendList.length">
          <div v-for="item in recommendList" :key="item.publish_id" class="book-card clickable" @click="openBookDetail(item)">
            <div class="card-badge" v-if="displayRegion !== '全国'">同城</div>
            <div class="book-cover-wrapper">
              <img :src="getFullImageUrl(item.image_url)" class="book-cover-img" loading="lazy" />
            </div>
            <div class="book-info">
              <div class="b-name">{{ item.book_name }}</div>
              <div class="b-meta">
                <span>♻️ 减排 5.5kg</span>
                <span class="price">￥{{ item.price }}</span>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="loading-hint">智能计算中...</div>
      </section>
    </main>

    <footer class="lg-footer">流转阁 Loop © 2026 | 守护地球，从每一本书的循环开始</footer>
    
    <!-- 图书详情弹窗 -->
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
              <span class="label" v-if="selectedBook.publisher_nickname">发布者：{{ selectedBook.publisher_nickname }}</span>
            </div>

            <div class="modal-actions">
              <button v-if="selectedBook.publish_type === 0" class="btn-primary buy-btn" @click="buyNow(selectedBook)">🛒 立即购买</button>
              <button class="btn-primary contact-btn" @click="contactPublisher(selectedBook)">💬 联系{{ selectedBook.publish_type === 0 ? '卖家' : '买家' }}</button>
              <button class="favorite-btn" @click="addToFavorite(selectedBook)">❤️ 收藏</button>
        </div>
        </div>
        </div>
      </div>
    </div>
    <PortraitInitModal :visible="showPortraitModal" @success="onPortraitSuccess" @skip="onPortraitSkip" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { auth, carbon, stats as statsApi, recommend, publish, track, bookshelf, BASE, order } from '../api'
import PortraitInitModal from '../components/PortraitInitModal.vue'

const router = useRouter()

// --- 用户状态 ---
const user = ref(null)
const showPortraitModal = ref(false)

const loadUser = () => {
  try {
    const raw = localStorage.getItem('user')
    if (raw) {
      user.value = JSON.parse(raw)
      // 逻辑：如果画像不完整，且本次登录会话（Session）还未弹出过，则显示
      if (user.value.needsPortrait && !sessionStorage.getItem('portrait_prompted')) {
        showPortraitModal.value = true
        // 立即标记为已弹出，确保本次登录期间（切换首页等）不再重复出现
        sessionStorage.setItem('portrait_prompted', '1')
      }
    }
  } catch (_) {}
}

const onPortraitSuccess = () => {
  showPortraitModal.value = false
  // 成功后重新拉取推荐数据
  fetchRealData()
}

const onPortraitSkip = () => {
  showPortraitModal.value = false
  // 点击跳过也会关闭，且因为 portrait_prompted 已设置，本次登录不再弹
}
const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  user.value = null
  router.push('/login')
}

// --- 核心状态 ---
const mapLevel = ref('country') 
const hoverRegion = ref('')      
const currentProvince = ref('')  
const currentCity = ref('')      
const mapDataCache = ref({})     
const bookFilter = ref('all')    
const selectedBook = ref(null)   
const nearbyBooks = ref([])

// 接口数据
const realCarbonStats = ref({ save_trees: 0, reduce_carbon: 0, save_money: 0, total_books: 0 })
const realOverviewData = ref({ categoryHot: [], conditionRatio: [] })
const recommendList = ref([])

const getFullImageUrl = (url) => url ? (url.startsWith('http') ? url : `${BASE || ''}${url}`) : ''

const getConditionLabel = (val) => {
  if (val >= 10) return '全新'
  if (val >= 9) return '九成新'
  if (val >= 8) return '八成新'
  return '成色一般'
}

const provinceAdcodeMap = {
  '北京市': '110000', '天津市': '120000', '河北省': '130000', '山西省': '140000', '内蒙古自治区': '150000',
  '辽宁省': '210000', '吉林省': '220000', '黑龙江省': '230000', '上海市': '310000', '江苏省': '320000',
  '浙江省': '330000', '安徽省': '340000', '福建省': '350000', '江西省': '360000', '山东省': '370000',
  '河南省': '410000', '湖北省': '420000', '湖南省': '430000', '广东省': '440000', '广西壮族自治区': '450000',
  '海南省': '460000', '重庆市': '500000', '四川省': '510000', '贵州省': '520000', '云南省': '530000',
  '西藏自治区': '540000', '陕西省': '610000', '甘肃省': '620000', '青海省': '630000', '宁夏回族自治区': '640000',
  '新疆维吾尔自治区': '650000', '台湾省': '710000', '香港特别行政区': '810000', '澳门特别行政区': '820000'
}

const displayRegion = computed(() => {
  if (mapLevel.value === 'city' && currentCity.value) return currentCity.value
  if (mapLevel.value === 'province' && currentProvince.value) return currentProvince.value
  return hoverRegion.value || '全国'
})

const fetchRealData = async () => {
  try {
    const [cRes, sRes, rRes] = await Promise.all([
      carbon.stats(),
      statsApi.overview(),
      recommend.list({ limit: 12 })
    ])
    realCarbonStats.value = cRes || realCarbonStats.value
    realOverviewData.value = sRes || realOverviewData.value
    recommendList.value = rRes?.list || []
    
    // 数据到达后立即触发饼图重绘
    nextTick(() => {
      renderPie()
    })
  } catch (e) { 
    console.error('首页数据加载失败:', e)
  }
}

const currentStats = computed(() => {
  const isNational = displayRegion.value === '全国'
  return {
    green: [
      { label: '挽救树木', value: isNational ? realCarbonStats.value.save_trees : (realCarbonStats.value.save_trees / 34).toFixed(0), unit: '棵', icon: '🌲' },
      { label: '减少碳排放', value: isNational ? realCarbonStats.value.reduce_carbon : (realCarbonStats.value.reduce_carbon / 34).toFixed(1), unit: 'kg', icon: '📉' },
      { label: '节约金额', value: isNational ? realCarbonStats.value.save_money : (realCarbonStats.value.save_money / 34).toFixed(1), unit: '元', icon: '💰' },
      { label: '累计流转', value: isNational ? realCarbonStats.value.total_books : (realCarbonStats.value.total_books / 34).toFixed(0), unit: '本', icon: '📦' }
    ],
    logs: [
      { time: '10:02', msg: `${displayRegion.value}用户 上架了书籍` },
      { time: '09:55', msg: `${displayRegion.value}中心 完成碳核销` },
      { time: '09:40', msg: `今日流转突破新高` }
    ],
    book: {
      total: isNational ? realCarbonStats.value.total_books : (realCarbonStats.value.total_books / 34).toFixed(0),
      tags: realOverviewData.value.categoryHot.length ? realOverviewData.value.categoryHot.map(c => c.name) : ['文学', '技术', '教育'],
      condition: realOverviewData.value.conditionRatio.length ? realOverviewData.value.conditionRatio : [{ value: 100, name: '加载中' }]
    }
  }
})

// --- ECharts 地图逻辑 ---
let myChart = null
let pieChart = null
let amapInstance = null
let amapMarkers = []

const initECharts = async () => {
  const chartDom = document.getElementById('china-map-chart')
  if (!chartDom) return
  myChart = echarts.init(chartDom)
  await renderChinaMap()
  
  myChart.on('mouseover', (params) => {
    if (params.componentType === 'geo' && params.name) hoverRegion.value = params.name
  })
  myChart.on('mouseout', () => hoverRegion.value = '')
  myChart.on('click', onMapClick)
  
  initPieChart()
  window.addEventListener('resize', onResize)
}

const onResize = () => { myChart?.resize(); pieChart?.resize() }

const renderChinaMap = async () => {
  if (!mapDataCache.value['china']) {
    const res = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    mapDataCache.value['china'] = await res.json()
  }
  echarts.registerMap('china', mapDataCache.value['china'])
  
  const routes = []
  try {
    const data = await track.list({ level: 'country' })
    const list = data?.list || []
    
    if (list.length > 0) {
      list.forEach(t => {
        if (t.coords && t.coords[0] && t.coords[1]) {
          routes.push({ 
            coords: t.coords,
            value: t.value || 0,
            fromName: t.fromName || '未知起点',
            toName: t.toName || '未知终点'
          })
        }
      })
    } else {
      // 兜底数据：确保无流转记录时仍有动态效果
      routes.push(
        { fromName: '西安', toName: '北京', coords: [[108.948024, 34.263161], [116.405285, 39.904989]], value: 128 },
        { fromName: '上海', toName: '西安', coords: [[121.472644, 31.231706], [108.948024, 34.263161]], value: 85 },
        { fromName: '广州', toName: '西安', coords: [[113.280637, 23.125178], [108.948024, 34.263161]], value: 64 },
        { fromName: '成都', toName: '西安', coords: [[104.065735, 30.659462], [108.948024, 34.263161]], value: 42 }
      )
    }
  } catch (_) {
    // 异常兜底
    routes.push({ fromName: '陕西', toName: '西安', coords: [[108.948024, 34.263161], [108.948024, 34.263161]], value: 256 })
  }

  myChart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      show: true,
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      borderColor: '#10b981',
      borderWidth: 1,
      textStyle: { color: '#064e3b', fontWeight: 'bold' },
      formatter: (params) => {
        if (params.seriesType === 'lines') {
          return `<div style="padding: 3px 6px;">
            <div style="margin-bottom: 4px;">🚀 路线: ${params.data.fromName} &rarr; ${params.data.toName}</div>
            <div style="color: #10b981;">📦 累计流转: ${params.data.value} 册</div>
          </div>`;
        }
        return params.name;
      }
    },
    geo: {
      map: 'china', roam: false, zoom: 1.2,
      itemStyle: { areaColor: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(52, 211, 153, 0.5)', borderWidth: 1 },
      emphasis: { itemStyle: { areaColor: 'rgba(16, 185, 129, 0.4)', borderColor: '#34d399', borderWidth: 2 }, label: { show: true, color: '#fff' } }
    },
    series: [{
      type: 'lines', coordinateSystem: 'geo', zlevel: 2,
      effect: { show: true, period: 4, trailLength: 0.1, color: '#fbbf24', symbolSize: 5 },
      lineStyle: { 
        color: '#34d399', 
        width: 2, 
        curveness: 0.2, 
        opacity: 0.8 
      },
      data: routes
    }]
  }, true)
}

const onMapClick = async (params) => {
  if (params.componentType !== 'geo' || !params.name) return
  
  if (mapLevel.value === 'country') {
    const name = params.name
    const fullName = provinceAdcodeMap[name] ? name : (Object.keys(provinceAdcodeMap).find(k => k.startsWith(name)) || name)
    const adcode = provinceAdcodeMap[fullName]
    if (adcode) {
      currentProvince.value = fullName
      mapLevel.value = 'province'
      await loadProvinceMap(fullName, adcode)
    }
  } else if (mapLevel.value === 'province') {
    enterCityMap(params.name)
  }
}

const loadProvinceMap = async (name, adcode) => {
  try {
  if (!mapDataCache.value[adcode]) {
    const res = await fetch(`https://geo.datav.aliyun.com/areas_v3/bound/${adcode}_full.json`)
    mapDataCache.value[adcode] = await res.json()
  }
  echarts.registerMap(name, mapDataCache.value[adcode])
    
    // 先切换底图
  myChart.setOption({
      geo: { 
        map: name, 
        roam: false, 
        zoom: 1.2, 
        itemStyle: { areaColor: 'rgba(96, 165, 250, 0.15)', borderColor: 'rgba(96, 165, 250, 0.5)' }, 
        label: { show: true, color: '#fff' } 
      },
      series: [{ type: 'lines', data: [] }]
  }, true)

    // 异步加载飞线
    const data = await track.list({ level: 'province', provinceName: name })
    const routes = []
    const list = data?.list || []

    if (list.length > 0) {
      list.forEach(t => {
        if (t.coords) {
          routes.push({ 
            coords: t.coords, 
            value: t.value || 0,
            fromName: t.fromName || (name.replace('省', '') + '节点'),
            toName: t.toName || (name.replace('省', '') + '节点')
          })
        }
      })
    } else {
      // 省级数据兜底 (示例：以陕西为例)
      if (name.includes('陕西')) {
        routes.push(
          { fromName: '西安', toName: '延安', coords: [[108.948024, 34.263161], [109.49081, 36.59653]], value: 45 },
          { fromName: '宝鸡', toName: '西安', coords: [[107.14487, 34.36931], [108.948024, 34.263161]], value: 32 },
          { fromName: '榆林', toName: '西安', coords: [[109.741193, 38.290162], [108.948024, 34.263161]], value: 28 },
          { fromName: '汉中', toName: '西安', coords: [[107.028621, 33.077668], [108.948024, 34.263161]], value: 19 }
        )
      } else {
        // 其他省份随机生成 2 条在该省范围内的模拟飞线
        const center = mapDataCache.value[adcode].features[0].properties.cp || [108.9, 34.2]
        routes.push(
          { fromName: '区域节点 A', toName: '区域中心', coords: [[center[0] - 0.5, center[1] - 0.5], center], value: 15 },
          { fromName: '区域节点 B', toName: '区域中心', coords: [[center[0] + 0.5, center[1] + 0.5], center], value: 12 }
        )
      }
    }
    
    myChart.setOption({
      tooltip: {
        show: true,
        trigger: 'item',
        formatter: (params) => {
          if (params.seriesType === 'lines') {
            return `<div style="padding: 3px 6px;">
              <div style="margin-bottom: 4px;">🚀 路线: ${params.data.fromName} &rarr; ${params.data.toName}</div>
              <div style="color: #60a5fa;">📦 累计流转: ${params.data.value} 册</div>
            </div>`;
          }
          return params.name;
        }
      },
      series: [{
        type: 'lines', coordinateSystem: 'geo', zlevel: 2,
        effect: { show: true, period: 4, trailLength: 0.1, color: '#fbbf24', symbolSize: 4 },
        lineStyle: { color: '#60a5fa', width: 2, curveness: 0.2, opacity: 0.8 },
        data: routes
      }]
    })
  } catch (e) {
    console.error('加载省级地图失败:', e)
    mapLevel.value = 'country'
    currentProvince.value = ''
    renderChinaMap()
  }
}

const backToParentMap = () => {
  if (mapLevel.value === 'city') {
    mapLevel.value = 'province'
    currentCity.value = ''
    if (amapInstance) { amapInstance.destroy(); amapInstance = null }
    loadProvinceMap(currentProvince.value, provinceAdcodeMap[currentProvince.value])
  } else {
    mapLevel.value = 'country'
    currentProvince.value = ''
    renderChinaMap()
  }
}

// --- 高德实景地图逻辑 ---
const enterCityMap = async (cityName) => {
  currentCity.value = cityName.includes('市') ? cityName : cityName + '市'
  mapLevel.value = 'city'
  await nextTick()
  if (!window.AMap) {
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=43c5623938b382b46ef468db8b30be5e&plugin=AMap.Marker,AMap.Geocoder,AMap.DistrictSearch`
    script.onload = () => initAMap(currentCity.value)
    document.head.appendChild(script)
  } else {
    initAMap(currentCity.value)
  }
}

const initAMap = async (cityName) => {
  const container = document.getElementById('city-map-container')
  if (!container) return

  if (amapInstance) {
    try { amapInstance.destroy() } catch (_) {}
    amapInstance = null
  }

  const defaultCenter = cityName.includes('西安')
    ? [108.983, 34.228] // 西安理工大学曲江校区附近坐标
    : [116.397428, 39.90923]

  amapInstance = new window.AMap.Map(container, {
    zoom: 14, // 稍微放大一点，方便看清校区附近
    center: defaultCenter,
    viewMode: '3D',
    mapStyle: 'amap://styles/standard'
  })

  const district = new window.AMap.DistrictSearch({ extensions: 'base', level: 'city' })
  district.search(cityName, (status, result) => {
    if (status === 'complete' && result.districtList.length > 0) {
      const { center } = result.districtList[0]
      amapInstance.setZoomAndCenter(12, [center.lng, center.lat])
      setTimeout(() => updateBookMarkers(), 300)
    } else {
      amapInstance.setCity(cityName, () => updateBookMarkers())
    }
  })

  amapInstance.on('moveend', updateBookMarkers)
  amapInstance.on('zoomend', updateBookMarkers)
}

const updateBookMarkers = async () => {
  if (!amapInstance) return
  amapMarkers.forEach(m => m.setMap(null))
  amapMarkers = []
  
  try {
    const b = amapInstance.getBounds()
    const sw = b.getSouthWest(), ne = b.getNorthEast()
    const params = { minLng: sw.lng, maxLng: ne.lng, minLat: sw.lat, maxLat: ne.lat }
    if (bookFilter.value !== 'all') params.publishType = bookFilter.value === 'sell' ? 0 : 1
    
    const data = await publish.mapMarkers(params)
    nearbyBooks.value = data?.markers || []
    
    nearbyBooks.value.forEach(book => {
      const type = book.publish_type === 0 ? 'sell' : 'buy'
      const m = new window.AMap.Marker({
        position: [book.longitude, book.latitude],
        content: `<div class="custom-marker ${type}"><div class="marker-icon">${type === 'sell' ? '📚' : '🔍'}</div><div class="marker-price">¥${book.price}</div></div>`,
        offset: new window.AMap.Pixel(-20, -40)
      })
      m.on('click', async () => {
        try {
          const data = await publish.get(book.publish_id)
          selectedBook.value = data
        } catch (e) {
          selectedBook.value = book
        }
      })
      m.setMap(amapInstance)
      amapMarkers.push(m)
    })
  } catch (_) {}
}

const highlightBook = (book) => { selectedBook.value = book }

const initPieChart = () => {
  const pieDom = document.getElementById('pie-chart')
  if (!pieDom) return
  pieChart = echarts.init(pieDom)
  renderPie()
}

const renderPie = () => {
  pieChart?.setOption({
    backgroundColor: 'transparent',
    series: [{
      type: 'pie', radius: ['40%', '70%'], avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8 },
      label: { show: true, color: 'rgba(15, 23, 42, 0.85)', fontSize: 12 },
      data: currentStats.value.book.condition || []
    }]
  })
}

watch(displayRegion, renderPie)
watch(bookFilter, updateBookMarkers)

async function openBookDetail(item) {
  try {
    const data = await publish.get(item.publish_id)
    selectedBook.value = data
  } catch (e) {
    alert(e.message || '获取详情失败')
  }
}

const contactPublisher = (b) => router.push(`/message?userId=${b.user_id}`)

async function buyNow(book) {
  try {
    await order.create({ publish_id: book.publish_id })
    alert('下单成功，请前往订单页面付款')
    selectedBook.value = null
    router.push('/order')
  } catch (e) {
    alert(e.message || '下单失败')
  }
}

const addToFavorite = async (b) => {
  try {
    await bookshelf.add({
      publish_id: b.publish_id,
      shelf_type: 1 
    })
    alert(`已收藏《${b.book_name}》`)
  } catch (e) {
    alert(e.message || '收藏失败')
  }
}
const dynamicBgStyle = computed(() => ({ background: 'var(--bg-gradient)' }))

onMounted(() => { loadUser(); fetchRealData(); initECharts() })
onBeforeUnmount(() => { window.removeEventListener('resize', onResize) })
</script>

<style scoped>
.lg-app { min-height: 100vh; color: var(--text-main); position: relative; overflow-x: hidden; }
.forest-overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; background-image: url("https://www.transparenttextures.com/patterns/cubes.png"); opacity: 0.05; pointer-events: none; }

/* 推荐区域宽度 1400px (最大95%视窗) */
.container { width: 1400px; max-width: 95vw; margin: 0 auto; position: relative; z-index: 10; }

.lg-nav { height: 70px; display: flex; align-items: center; border-bottom: 1px solid rgba(47, 179, 125, 0.1); background: rgba(255, 255, 255, 0.45); backdrop-filter: blur(15px); }
.flex-between { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.brand { font-size: 24px; font-weight: 900; color: var(--primary-dark); letter-spacing: 1px; display: flex; flex-direction: column; line-height: 1; }
.brand .en { font-size: 10px; color: var(--text-soft); margin-top: 4px; letter-spacing: 2px; }
.nav-links a { margin: 0 20px; color: var(--text-soft); text-decoration: none; font-size: 15px; font-weight: 700; }
.nav-links a.active { color: var(--primary-dark); }
.user-zone { display: flex; align-items: center; gap: 12px; }
.avatar-circle { width: 32px; height: 32px; background: var(--primary-color); border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: bold; }
.user-name { font-size: 14px; font-weight: 700; }
.logout-link { background: transparent; color: var(--text-soft); cursor: pointer; font-size: 13px; }

/* 三栏布局：左320px，中自适应，右320px，高度600px */
.dashboard-grid { 
  display: grid; 
  grid-template-columns: 320px 1fr 320px; 
  gap: 24px; 
  margin-top: 40px; 
  height: 600px; 
}

/* 面板毛玻璃效果 */
.glass-panel { 
  background: rgba(255, 255, 255, 0.45); 
  backdrop-filter: blur(20px); 
  border: 1px solid rgba(255, 255, 255, 0.55); 
  border-radius: 20px; 
  padding: 24px; 
  display: flex; 
  flex-direction: column; 
  box-shadow: 0 12px 40px rgba(47, 179, 125, 0.12); 
  height: 100%;
}

/* 标题区域 */
.panel-header { margin-bottom: 24px; padding-left: 12px; }
.panel-header.green-border { border-left: 3px solid var(--primary-color); }
.panel-header.orange-border { border-left: 3px solid #fcd34d; }
.panel-header h3 { margin: 0; font-size: 18px; color: var(--primary-dark); font-weight: 900; }

/* 统计项：间距16px，图标24px，数值20px */
.stat-list { display: flex; flex-direction: column; gap: 16px; flex: 1; }
.stat-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: rgba(255,255,255,0.4); border-radius: 12px; }
.stat-icon { font-size: 24px; }
.stat-label { font-size: 12px; color: var(--text-soft); }
.stat-value { font-size: 20px; font-weight: 900; }

/* 底部动态日志区域：1px浅色分割线 */
.history-box { margin-top: auto; border-top: 1px solid rgba(47, 179, 125, 0.1); padding-top: 15px; }
.history-box h4 { font-size: 13px; color: var(--primary-dark); margin-bottom: 10px; }
.log-row { font-size: 12px; color: var(--text-soft); margin-bottom: 6px; display: flex; justify-content: space-between; }
.log-row .time { color: var(--primary-color); width: 40px; font-weight: bold; }

/* 中间地图区域 */
.map-container { position: relative; width: 100%; height: 600px; }
.chart-canvas { width: 100%; height: 100%; border-radius: 20px; }

/* 控制栏：绝对定位顶部10px */
.map-controls { position: absolute; top: 10px; left: 10px; right: 10px; z-index: 10; display: flex; align-items: center; gap: 10px; }
.back-btn { background: var(--primary-color); border: none; padding: 8px 16px; border-radius: 20px; font-size: 13px; color: #fff; font-weight: bold; cursor: pointer; }
.lock-tag { font-size: 12px; color: #d97706; background: rgba(255,255,255,0.8); padding: 6px 12px; border-radius: 20px; }
.book-filter { display: flex; gap: 8px; margin-left: auto; background: rgba(255,255,255,0.8); padding: 4px; border-radius: 20px; }
.filter-btn { padding: 6px 12px; border: none; border-radius: 16px; font-size: 12px; background: transparent; color: var(--text-soft); cursor: pointer; }
.filter-btn.active { background: var(--primary-color); color: #fff; font-weight: bold; }

/* 地图图例：绝对定位底部50px */
.map-legend { position: absolute; bottom: 50px; left: 10px; z-index: 10; display: flex; flex-direction: column; gap: 8px; background: rgba(255,255,255,0.8); padding: 12px; border-radius: 12px; }
.legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.legend-color { width: 12px; height: 12px; border-radius: 3px; }
.legend-color.sell { background: #fbbf24; }
.legend-color.buy { background: #60a5fa; }

/* 底部提示：绝对定位底部 */
.map-footer-text { position: absolute; bottom: 0; width: 100%; text-align: center; font-size: 12px; color: var(--text-soft); padding: 8px; background: linear-gradient(to top, rgba(255,255,255,0.6), transparent); border-radius: 0 0 20px 20px; pointer-events: none; }

/* 右侧：总量字体36px，饼图高160px */
.book-stat-box { display: flex; flex-direction: column; gap: 20px; flex: 1; overflow: hidden; }
.big-num { font-size: 36px; font-weight: 900; color: var(--primary-dark); }
.mini-chart { width: 100%; height: 160px; }
.nearby-books { display: flex; flex-direction: column; gap: 10px; flex: 1; min-height: 0; }
.book-list-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
.book-item { background: rgba(255,255,255,0.4); padding: 10px; border-radius: 8px; border: 1px solid transparent; cursor: pointer; transition: 0.3s; position: relative; }
.book-item:hover { background: #fff; transform: translateX(5px); border-color: var(--primary-color); }

/* 智能推荐板块：上边距40px，四列网格 */
.recommend-section { margin-top: 40px; margin-bottom: 60px; }
.book-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-top: 20px; }
.book-card { position: relative; background: rgba(255,255,255,0.45); padding: 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.6); text-decoration: none; color: inherit; transition: 0.3s; display: flex; align-items: center; gap: 15px; }
.book-card:hover { transform: translateY(-5px); background: #fff; border-color: var(--primary-color); }
.card-badge { position: absolute; top: 0; left: 0; background: #059669; font-size: 10px; padding: 2px 8px; border-radius: 20px 0 12px 0; color: #fff; font-weight: bold; }
.book-cover-wrapper { width: 50px; height: 70px; flex-shrink: 0; border-radius: 4px; overflow: hidden; background: rgba(0,0,0,0.05); }
.book-cover-img { width: 100%; height: 100%; object-fit: cover; }
.book-cover-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 24px; background: rgba(47,179,125,0.1); }
.book-info { flex: 1; overflow: hidden; }
.b-name { font-size: 14px; font-weight: bold; margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.b-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-soft); }

.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.55rem;
  border-radius: 10px;
  border: 1px solid rgba(47, 179, 125, 0.25);
  background: rgba(47, 179, 125, 0.08);
  color: var(--primary-dark);
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  cursor: default;
}

.tag-pill .tag-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
  font-size: 11px;
  font-weight: 900;
}

.tag-pill.t-1 { border-color: rgba(96, 165, 250, 0.35); background: rgba(96, 165, 250, 0.12); color: #2563eb; }
.tag-pill.t-2 { border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.15); color: #d97706; }
.tag-pill.t-3 { border-color: rgba(168, 85, 247, 0.35); background: rgba(168, 85, 247, 0.12); color: #7c3aed; }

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

@media (max-width: 768px) {
  .modal-main { flex-direction: column; }
  .modal-cover { width: 100%; height: 250px; }
  .modal-info { padding: 24px; }
}
.lg-footer { text-align: center; color: var(--text-soft); font-size: 12px; padding: 40px 0; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
:global(.custom-marker) { display: flex; flex-direction: column; align-items: center; cursor: pointer; }
:global(.marker-icon) { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #fff; }
:global(.custom-marker.sell .marker-icon) { background: #fbbf24; }
:global(.custom-marker.buy .marker-icon) { background: #60a5fa; }
:global(.marker-price) { margin-top: 4px; background: rgba(0,0,0,0.7); color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: bold; }
</style>
