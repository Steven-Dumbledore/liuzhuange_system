const db = require('../config/db');
const { success, fail } = require('../utils/response');

// 中国各省省会坐标库
const REGION_COORDS = {
  '陕西省': [108.948024, 34.263161], '北京市': [116.407394, 39.904211], '天津市': [117.190182, 39.125596],
  '上海市': [121.472644, 31.231706], '重庆市': [106.504962, 29.533155], '河北省': [114.502461, 38.045474],
  '山西省': [112.549248, 37.857014], '辽宁省': [123.429096, 41.796767], '吉林省': [125.324542, 43.886841],
  '黑龙江省': [126.642464, 45.756967], '江苏省': [118.767413, 32.041544], '浙江省': [120.153576, 30.287459],
  '安徽省': [117.283042, 31.86119], '福建省': [119.306239, 26.075302], '江西省': [115.892151, 28.676493],
  '山东省': [117.000923, 36.675807], '河南省': [113.665412, 34.757975], '湖北省': [114.298572, 30.584355],
  '湖南省': [112.982279, 28.19409], '广东省': [113.280637, 23.125178], '广西壮族自治区': [108.320004, 22.82402],
  '海南省': [110.33119, 20.031971], '四川省': [104.065735, 30.659462], '贵州省': [106.713478, 26.578343],
  '云南省': [102.712251, 25.040609], '西藏自治区': [91.132212, 29.660361], '青海省': [101.778916, 36.623178],
  '甘肃省': [103.823557, 36.058039], '宁夏回族自治区': [106.278179, 38.466392], '内蒙古自治区': [111.670801, 40.818311],
  '新疆维吾尔自治区': [87.617733, 43.792818], '台湾省': [121.509062, 25.044332], '香港特别行政区': [114.173355, 22.278406],
  '澳门特别行政区': [113.54909, 22.198951]
};

/**
 * 获取基于真实订单聚合的交易轨迹
 */
async function list(req, res) {
  try {
    const { level = 'country', provinceName } = req.query;
    
    const [rows] = await db.query(`
      SELECT 
        tt.start_longitude, tt.start_latitude, 
        tt.end_longitude, tt.end_latitude,
        o.order_id
      FROM transaction_track tt
      JOIN order_info o ON tt.order_id = o.order_id
      WHERE o.order_status = 3
    `);

    const aggregateMap = {};

    // 简单本地逻辑识别省份
    const identifyProv = (lng, lat) => {
      const ln = parseFloat(lng); const lt = parseFloat(lat);
      if (ln > 105 && ln < 112 && lt > 31 && lt < 39) return '陕西省';
      if (ln > 115 && ln < 122 && lt > 38 && lt < 42) return '北京市';
      if (ln > 110 && ln < 116 && lt > 20 && lt < 26) return '广东省';
      if (ln > 100 && ln < 103 && lt > 35 && lt < 40) return '青海省';
      return '其他';
    };

    rows.forEach(t => {
      const fromProv = identifyProv(t.start_longitude, t.start_latitude);
      if (level === 'country') {
        const toProv = identifyProv(t.end_longitude, t.end_latitude);
        if (fromProv === '其他' || toProv === '其他' || fromProv === toProv) return;

        const key = `${fromProv}->${toProv}`;
        if (!aggregateMap[key]) {
          aggregateMap[key] = {
            fromName: fromProv, toName: toProv,
            coords: [REGION_COORDS[fromProv], REGION_COORDS[toProv]],
            value: 0
          };
        }
        aggregateMap[key].value++;
      } else if (fromProv === provinceName) {
        // 省级/市级视图：直接使用原始轨迹坐标，不再解析城市名，确保响应速度
        const key = `${t.start_longitude}_${t.start_latitude}->${t.end_longitude}_${t.end_latitude}`;
          if (!aggregateMap[key]) {
            aggregateMap[key] = {
            coords: [[parseFloat(t.start_longitude), parseFloat(t.start_latitude)], [parseFloat(t.end_longitude), parseFloat(t.end_latitude)]],
            value: 0
            };
        }
            aggregateMap[key].value++;
      }
    });

    return success(res, { list: Object.values(aggregateMap) });
  } catch (err) {
    console.error('[ERROR] 获取轨迹失败:', err);
    return fail(res, '查询失败');
  }
}

module.exports = { list };
