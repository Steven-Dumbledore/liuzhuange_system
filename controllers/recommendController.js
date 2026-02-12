const db = require('../config/db');
const { success, fail } = require('../utils/response');

/**
 * 混合推荐算法：Item-CF + Content-Based
 * Final_Score = α × CF_Score + β × Content_Score
 */
async function recommend(req, res) {
  try {
    const userId = req.user?.user_id;
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    
    // 权重配置 (初期侧重内容推荐)
    const alpha = 0.4; // CF 权重
    const beta = 0.6;  // 内容权重

    // 1. 获取所有待推荐的“在售”书籍基础候选集 (排除用户本人发布的和已下架的)
    let candidateSql = `
      SELECT bp.publish_id, bp.book_id, bp.user_id, bp.price, bp.book_condition, bp.location, bp.image_url,
             bb.book_name, bb.book_category, bb.author, bb.isbn
      FROM book_publish bp
      JOIN book_base bb ON bp.book_id = bb.book_id
      JOIN sys_user u ON bp.user_id = u.user_id
      WHERE bp.status = 0 AND bp.publish_type = 0 AND (u.status = 0 OR u.status IS NULL)
    `;
    const candidateParams = [];
    if (userId) {
      candidateSql += ' AND bp.user_id != ?';
      candidateParams.push(userId);
    }
    const [candidates] = await db.query(candidateSql, candidateParams);

    if (candidates.length === 0) return success(res, { list: [] });

    // 2. 初始化得分 Map
    const scores = new Map();
    candidates.forEach(c => {
      scores.set(c.publish_id, { book: c, cf: 0, content: 0, final: 0 });
    });

    if (userId) {
      // --- 模块一：基于物品的协同过滤 (Item-CF) ---
      // 获取当前用户的行为历史
      const [userActions] = await db.query(
        'SELECT book_base_id, behavior_score FROM user_recommend_preference WHERE user_id = ?',
        [userId]
      );

      if (userActions.length > 0) {
        const userBookIds = userActions.map(a => a.book_base_id);
        
        // 计算物品相似度 (简化版：共现权重)
        // 找到也喜欢这些书的其他用户
        const [similarItems] = await db.query(`
          SELECT p2.book_base_id as target_book_id, SUM(p1.behavior_score * p2.behavior_score) as similarity
          FROM user_recommend_preference p1
          JOIN user_recommend_preference p2 ON p1.user_id = p2.user_id
          WHERE p1.book_base_id IN (?) AND p2.book_base_id NOT IN (?)
          GROUP BY p2.book_base_id
        `, [userBookIds, userBookIds]);

        const simMap = new Map();
        similarItems.forEach(item => simMap.set(item.target_book_id, parseFloat(item.similarity)));

        // 累计 CF 得分
        candidates.forEach(c => {
          if (simMap.has(c.book_id)) {
            const scoreObj = scores.get(c.publish_id);
            scoreObj.cf = simMap.get(c.book_id);
          }
        });
      }

      // --- 模块二：基于内容与用户画像的推荐 ---
      const [portraits] = await db.query(
        'SELECT interest_book_types, profession, major FROM user_portrait WHERE user_id = ?',
        [userId]
      );

      if (portraits.length > 0) {
        const p = portraits[0];
        const userInterests = (p.interest_book_types || '').split(',').filter(Boolean);
        const userProfileTags = [p.profession, p.major, ...userInterests].filter(Boolean);

        candidates.forEach(c => {
          let contentMatch = 0;
          // 类别匹配权重最高
          if (userInterests.includes(c.book_category)) contentMatch += 5;
          // 其他画像标签匹配
          userProfileTags.forEach(tag => {
            if (c.book_name.includes(tag) || (c.author && c.author.includes(tag))) contentMatch += 2;
          });
          
          const scoreObj = scores.get(c.publish_id);
          scoreObj.content = contentMatch;
        });
      }
    }

    // 3. 归一化与加权融合
    const scoreList = Array.from(scores.values());
    
    // 简单的最大值归一化
    const maxCf = Math.max(...scoreList.map(s => s.cf), 1);
    const maxContent = Math.max(...scoreList.map(s => s.content), 1);

    scoreList.forEach(s => {
      const normCf = s.cf / maxCf;
      const normContent = s.content / maxContent;
      s.final = (alpha * normCf) + (beta * normContent);
      
      // 冷启动/无行为用户：引入随机因子增强探索
      if (!userId || (s.cf === 0 && s.content === 0)) {
        s.final = Math.random() * 0.1; 
      }
    });

    // 4. 排序并返回
    const result = scoreList
      .sort((a, b) => b.final - a.final)
      .slice(0, limit)
      .map(s => ({
        ...s.book,
        recommend_score: s.final.toFixed(4)
      }));

    // 补全封面兜底 (与之前逻辑保持一致)
    const finalized = result.map(b => {
      if (!b.image_url) {
        b.image_url = b.isbn 
          ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(b.isbn)}-L.jpg`
          : 'https://covers.openlibrary.org/b/isbn/9787506365437-L.jpg';
      }
      return b;
    });

    return success(res, { list: finalized });
  } catch (err) {
    console.error('[ERROR] 混合推荐失败:', err);
    return fail(res, '推荐计算失败');
  }
}

/**
 * 埋点接口：按文档要求记录用户行为
 * 购买=5分，收藏=4分，浏览详情=2分
 */
async function trackBehavior(req, res) {
  try {
    const userId = req.user?.user_id;
    if (!userId) return success(res, null);

    const { book_base_id, publish_id, behavior_type } = req.body;
    
    // 行为评分映射 (按文档)
    const scoreMap = {
      1: 2.0, // 浏览详情 (文档要求2)
      2: 4.0, // 收藏 (文档要求4)
      3: 5.0, // 购买 (文档要求5)
    };

    const score = scoreMap[behavior_type] || 1.0;

    await db.query(
      `INSERT INTO user_recommend_preference (user_id, book_base_id, publish_id, behavior_type, behavior_score)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         behavior_score = behavior_score + ?, 
         behavior_time = NOW()`,
      [userId, book_base_id, publish_id, behavior_type, score, score * 0.1]
    );

    return success(res, null);
  } catch (err) {
    console.error('[ERROR] 埋点失败:', err);
    return fail(res, '记录失败');
  }
}

module.exports = { recommend, trackBehavior };
