const crypto = require('crypto');

// 配置
const APP_SECRET = 'xd8upfycnwb8uxk7tmypx3aam9yefppr';

// 回调签名验证算法
function verifyCallbackSignature(postData, urlParams) {
  // 1. 获取json数据（通常是字符串形式）
  const jsonString = typeof postData.json === 'string' ? postData.json : JSON.stringify(postData.json);

  // 2. 获取timestamp
  const timestamp = urlParams.timestamp;

  // 3. 构建签名字符串：AppSecret + "json" + JSON字符串 + "timestamp" + timestamp值 + AppSecret
  const signString = APP_SECRET + 'json' + jsonString + 'timestamp' + timestamp + APP_SECRET;

  // 4. MD5加密并转为小写
  const calculatedSign = crypto.createHash('md5').update(signString, 'utf8').digest('hex').toLowerCase();

  return {
    signString,
    calculatedSign,
    receivedSign: urlParams.sign.toLowerCase(),
    isValid: calculatedSign === urlParams.sign.toLowerCase()
  };
}

// 测试回调签名验证
function testCallbackSignature(postData, urlParams, description) {
  console.log(`\n=== ${description} ===`);

  const result = verifyCallbackSignature(postData, urlParams);

  console.log('📋 回调数据:');
  console.log('- URL参数timestamp:', urlParams.timestamp);
  console.log('- URL参数aopic:', urlParams.aopic);
  console.log('- URL参数fromPlatform:', urlParams.fromPlatform || '无');
  console.log('- POST数据json:', typeof postData.json === 'string' ? postData.json : JSON.stringify(postData.json));

  console.log('\n🔐 签名计算:');
  console.log('- AppSecret:', APP_SECRET);
  console.log('- 签名原文:', result.signString);
  console.log('- 计算签名:', result.calculatedSign.toUpperCase());
  console.log('- 接收签名:', result.receivedSign.toUpperCase());

  console.log('✅ 验证结果:', result.isValid ? '通过' : '失败');

  return result.isValid;
}

// 测试数据1: 下单回调
const orderCallbackData = {
  urlParams: {
    timestamp: '1754295363',
    sign: 'C9B6CC042C2DC2114B09EAC92A38E34C',
    aopic: '2097152',
    fromPlatform: 'TbAlds'
  },
  postData: {
    json: "{\"Tid\":4667065167300393304,\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"Status\":\"WAIT_SELLER_SEND_GOODS\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"Payment\":\"10.00\",\"Type\":\"guarantee_trade\"}"
  }
};

// 测试数据2: 改备注回调
const memoCallbackData = {
  urlParams: {
    timestamp: '1754295430',
    sign: 'B99E15886D7DA23A55492B883CCB73D3',
    aopic: '524288',
    fromPlatform: 'TbAlds'
  },
  postData: {
    json: "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\\\\n内容：辉耀宝箱*100+帝国之坚*1\"}"
  }
};

// 使用官方示例进行测试
const officialExample = {
  urlParams: {
    timestamp: '11222212121',
    sign: 'f8aa165fc951f266667e0605d78b93af',
    aopic: '256'
  },
  postData: {
    json: '{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}'
  }
};

// 运行测试
console.log('🔐 回调签名验证测试');
console.log('AppSecret:', APP_SECRET);

// 先用官方示例测试算法是否正确
console.log('\n=== 官方示例测试（使用示例AppSecret） ===');
const originalSecret = APP_SECRET;
// 临时使用官方示例的AppSecret进行测试
const EXAMPLE_SECRET = '9f8g9d78sg9d8f8ew9f89ds9f8ds9af8';

// 手动计算官方示例
const exampleSignString = EXAMPLE_SECRET + 'json' + officialExample.postData.json + 'timestamp' + officialExample.urlParams.timestamp + EXAMPLE_SECRET;
const exampleCalculatedSign = crypto.createHash('md5').update(exampleSignString, 'utf8').digest('hex').toLowerCase();

console.log('官方示例签名原文:', exampleSignString);
console.log('官方示例计算签名:', exampleCalculatedSign);
console.log('官方示例期望签名:', officialExample.urlParams.sign.toLowerCase());
console.log('官方示例验证结果:', exampleCalculatedSign === officialExample.urlParams.sign.toLowerCase() ? '✅ 通过' : '❌ 失败');

// 用我们的AppSecret测试实际数据
const result1 = testCallbackSignature(orderCallbackData.postData, orderCallbackData.urlParams, '下单回调签名验证');
const result2 = testCallbackSignature(memoCallbackData.postData, memoCallbackData.urlParams, '改备注回调签名验证');

console.log('\n=== 测试总结 ===');
console.log('下单回调:', result1 ? '✅ 通过' : '❌ 失败');
console.log('改备注回调:', result2 ? '✅ 通过' : '❌ 失败');

if (!result1 && !result2) {
  console.log('\n⚠️  回调签名验证都失败了，可能需要：');
  console.log('1. 确认AppSecret是否正确');
  console.log('2. 确认实际的JSON数据格式');
  console.log('3. 检查timestamp值是否正确');
  console.log('4. 联系Agiso技术支持确认回调数据格式');
} else if (result1 || result2) {
  console.log('\n✅ 部分或全部验证通过，回调签名算法正确！');
}

console.log('\n📖 回调签名算法说明:');
console.log('签名格式: AppSecret + "json" + JSON字符串 + "timestamp" + timestamp值 + AppSecret');
console.log('然后进行MD5加密转小写');

// 添加详细的算法调试
console.log('\n=== 详细算法调试 ===');

// 测试不同的JSON格式
function testDifferentFormats() {
  const EXAMPLE_SECRET = '9f8g9d78sg9d8f8ew9f89ds9f8ds9af8';
  const timestamp = '11222212121';
  const expectedSign = 'f8aa165fc951f266667e0605d78b93af';

  // 尝试不同的JSON格式
  const jsonVariants = [
    '{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}',
    '{"Tid":"2067719225654838","Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}',
    '{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":3.00}',
    '{"Tid":"2067719225654838","Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":3.00}',
  ];

  console.log('目标签名:', expectedSign);
  console.log('');

  jsonVariants.forEach((jsonStr, index) => {
    console.log(`尝试格式 ${index + 1}:`, jsonStr);

    const signString = EXAMPLE_SECRET + 'json' + jsonStr + 'timestamp' + timestamp + EXAMPLE_SECRET;
    const calculatedSign = crypto.createHash('md5').update(signString, 'utf8').digest('hex').toLowerCase();

    console.log('  签名原文:', signString);
    console.log('  计算签名:', calculatedSign);
    console.log('  匹配结果:', calculatedSign === expectedSign ? '✅ 匹配' : '❌ 不匹配');
    console.log('');
  });

  // 测试可能的其他变体
  console.log('测试其他可能的变体:');

  // 可能没有引号包裹参数名
  const signString1 = EXAMPLE_SECRET + 'json{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}timestamp' + timestamp + EXAMPLE_SECRET;
  const calc1 = crypto.createHash('md5').update(signString1, 'utf8').digest('hex').toLowerCase();
  console.log('变体1 (无空格):', calc1, calc1 === expectedSign ? '✅' : '❌');

  // 可能有不同的参数顺序
  const signString2 = EXAMPLE_SECRET + 'timestamp' + timestamp + 'json{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}' + EXAMPLE_SECRET;
  const calc2 = crypto.createHash('md5').update(signString2, 'utf8').digest('hex').toLowerCase();
  console.log('变体2 (timestamp在前):', calc2, calc2 === expectedSign ? '✅' : '❌');

  // 可能JSON中的数字没有引号
  const signString3 = EXAMPLE_SECRET + 'json{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":3.00}timestamp' + timestamp + EXAMPLE_SECRET;
  const calc3 = crypto.createHash('md5').update(signString3, 'utf8').digest('hex').toLowerCase();
  console.log('变体3 (数字无引号):', calc3, calc3 === expectedSign ? '✅' : '❌');

  // 尝试URL编码
  const jsonEncoded = encodeURIComponent('{"Tid":2067719225654838,"Status":"WAIT_BUYER_CONFIRM_GOODS","TotalFee":"3.00"}');
  const signString4 = EXAMPLE_SECRET + 'json' + jsonEncoded + 'timestamp' + timestamp + EXAMPLE_SECRET;
  const calc4 = crypto.createHash('md5').update(signString4, 'utf8').digest('hex').toLowerCase();
  console.log('变体4 (URL编码):', calc4, calc4 === expectedSign ? '✅' : '❌');
}

testDifferentFormats();

// 专门测试改备注回调的转义字符问题
console.log('\n=== 改备注回调转义字符测试 ===');

function testMemoEscaping() {
  const timestamp = '1754295430';
  const expectedSign = 'B99E15886D7DA23A55492B883CCB73D3';

  // 原始数据（双反斜杠）
  const originalJson = "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\\\\n内容：辉耀宝箱*100+帝国之坚*1\"}";

  // 单反斜杠版本
  const singleSlashJson = "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\\n内容：辉耀宝箱*100+帝国之坚*1\"}";

  // 实际换行符版本
  const realNewlineJson = "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\n内容：辉耀宝箱*100+帝国之坚*1\"}";

  console.log('目标签名:', expectedSign.toLowerCase());
  console.log('');

  const variants = [
    { name: '双反斜杠 (\\\\n)', json: originalJson },
    { name: '单反斜杠 (\\n)', json: singleSlashJson },
    { name: '实际换行符', json: realNewlineJson }
  ];

  variants.forEach((variant, index) => {
    console.log(`测试 ${index + 1}: ${variant.name}`);

    const signString = APP_SECRET + 'json' + variant.json + 'timestamp' + timestamp + APP_SECRET;
    const calculatedSign = crypto.createHash('md5').update(signString, 'utf8').digest('hex').toLowerCase();

    console.log('  计算签名:', calculatedSign);
    console.log('  匹配结果:', calculatedSign === expectedSign.toLowerCase() ? '✅ 匹配' : '❌ 不匹配');
    console.log('');
  });

  // 显示原始字符串的长度和特殊字符
  console.log('调试信息:');
  console.log('- 双反斜杠版本长度:', originalJson.length);
  console.log('- 单反斜杠版本长度:', singleSlashJson.length);
  console.log('- 实际换行符版本长度:', realNewlineJson.length);

  // 找出SellerMemo部分进行对比
  const memoPattern = /\"SellerMemo\":\"([^"]*)\"/;
  const originalMemo = originalJson.match(memoPattern)?.[1];
  const singleMemo = singleSlashJson.match(memoPattern)?.[1];
  const realMemo = realNewlineJson.match(memoPattern)?.[1];

  console.log('- 双反斜杠SellerMemo:', originalMemo);
  console.log('- 单反斜杠SellerMemo:', singleMemo);
  console.log('- 实际换行SellerMemo:', realMemo);
}

testMemoEscaping(); 