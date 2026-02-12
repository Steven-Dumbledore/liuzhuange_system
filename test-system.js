/**
 * 系统测试脚本
 * 测试后端 API 是否正常响应
 */
const http = require('http');

const BASE_URL = 'http://localhost:3001';

function request(endpoint, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };
    if (token) {
      options.headers.Authorization = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('=== 流转阁系统测试 ===\n');

  // 1. 健康检查
  console.log('1. 测试健康检查...');
  try {
    const health = await request('/health');
    if (health.status === 200 && health.data.ok) {
      console.log('   ✓ 后端服务运行正常\n');
    } else {
      console.log('   ✗ 后端服务异常:', health.data);
      console.log('   请确保后端已启动: npm start\n');
      return;
    }
  } catch (err) {
    console.log('   ✗ 无法连接到后端:', err.message);
    console.log('   请确保后端已启动: npm start\n');
    return;
  }

  // 2. 测试注册
  console.log('2. 测试用户注册...');
  const testUser = {
    username: `test_${Date.now()}`,
    password: '123456',
    nickname: '测试用户',
  };
  try {
    const reg = await request('/api/auth/register', 'POST', testUser);
    if (reg.status === 200 && reg.data.code === 0) {
      console.log('   ✓ 注册成功:', testUser.username);
    } else {
      console.log('   ✗ 注册失败:', reg.data.message || reg.data);
    }
  } catch (err) {
    console.log('   ✗ 注册请求失败:', err.message);
  }

  // 3. 测试登录
  console.log('\n3. 测试用户登录...');
  let token = null;
  try {
    const login = await request('/api/auth/login', 'POST', {
      username: testUser.username,
      password: testUser.password,
    });
    if (login.status === 200 && login.data.code === 0 && login.data.data.token) {
      console.log('   ✓ 登录成功，获得 token');
      token = login.data.data.token;

      // 4. 测试获取用户信息
      console.log('\n4. 测试获取用户信息...');
      const profile = await request('/api/auth/profile', 'GET', null, token);
      if (profile.status === 200 && profile.data.code === 0) {
        console.log('   ✓ 获取用户信息成功');
      } else {
        console.log('   ✗ 获取用户信息失败:', profile.data.message || profile.data);
      }
    } else {
      console.log('   ✗ 登录失败:', login.data.message || login.data);
    }
  } catch (err) {
    console.log('   ✗ 登录请求失败:', err.message);
  }

  // 5. 测试公开接口
  console.log('\n5. 测试公开接口...');
  try {
    const market = await request('/api/publish/list?page=1&pageSize=5');
    if (market.status === 200) {
      console.log('   ✓ 书籍市场列表接口正常');
    } else {
      console.log('   ✗ 书籍市场列表接口异常:', market.data);
    }
  } catch (err) {
    console.log('   ✗ 书籍市场列表请求失败:', err.message);
  }

  try {
    const carbon = await request('/api/carbon/stats');
    if (carbon.status === 200 && carbon.data.code === 0) {
      console.log('   ✓ 减碳看板接口正常');
    } else {
      console.log('   ✗ 减碳看板接口异常:', carbon.data);
    }
  } catch (err) {
    console.log('   ✗ 减碳看板请求失败:', err.message);
  }

  console.log('\n=== 测试完成 ===');
  console.log('\n提示：');
  console.log('- 后端地址: http://localhost:3001');
  console.log('- 前端地址: http://localhost:5173 (运行 npm run dev 后)');
  console.log('- 数据库端口: 3306 (请确认 MySQL 已启动)');
}

runTests().catch(console.error);
