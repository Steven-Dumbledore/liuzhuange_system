/**
 * 生成订单编号：时间戳后几位 + 随机数
 */
function generateOrderNo() {
  const t = Date.now().toString().slice(-10);
  const r = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `LZ${t}${r}`;
}

module.exports = { generateOrderNo };
