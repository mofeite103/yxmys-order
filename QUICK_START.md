# 🚀 Agiso订单自动处理系统 - 快速开始

## ✅ 已配置信息

- **AppSecret**: `xd8upfycnwb8uxk7tmypx3aam9yefppr` ✅
- **发货接口**: `http://gw.api.agiso.com/alds/Trade/AldsProcessTrades` ✅
- **签名算法**: MD5(secret + 排序参数 + secret) ✅

## 🔧 待配置项

### 1. 商家授权AccessToken
需要商家到以下地址授权你的AppId：
- 授权地址：https://alds.agiso.com/aldstb/#/Open/Authorize
- 输入你的AppId，勾选权限，获取AccessToken

### 2. 配置环境变量
创建 `.env` 文件：
```env
# 服务器配置
PORT=3000

# MySQL 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=yxmys_order

# Agiso配置
ACCESS_TOKEN=从商家处获得的访问令牌
APP_SECRET=xd8upfycnwb8uxk7tmypx3aam9yefppr
AUTO_SHIP_URL=http://gw.api.agiso.com/alds/Trade/AldsProcessTrades
```

## 📊 系统运行

### 1. 安装和启动
```bash
# 安装依赖
npm install

# 启动开发环境
npm run dev

# 或构建生产版本
npm run build
npm start
```

### 2. 配置回调URL
在Agiso后台设置推送URL为：
```
http://your-domain.com/callback
```

## 🔄 工作流程

```
1. 买家下单 → POST /callback (aopic: 2097152)
2. 卖家改备注 → POST /callback (aopic: 524288)  
3. 系统自动解析备注：UID + 内容
4. 调用Agiso发货API完成发货
```

## 📝 备注格式要求

卖家必须按以下格式填写备注：
```
UID：用户游戏ID
内容：具体商品内容
```

示例：
```
UID：654dfasadf88562adfefa
内容：辉耀宝箱*100+帝国之坚*1
```

## 🧪 测试方法

### 1. 测试下单回调
```bash
curl -X POST http://localhost:3000/callback \
  -H "Content-Type: application/json" \
  -d '{
    "json": "{\"Tid\":4667065167300393304,\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"Status\":\"WAIT_SELLER_SEND_GOODS\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"Payment\":\"10.00\",\"Type\":\"guarantee_trade\"}",
    "sign": "C9B6CC042C2DC2114B09EAC92A38E34C",
    "aopic": "2097152",
    "timestamp": "1754295363",
    "fromPlatform": "TbAlds"
  }'
```

### 2. 测试改备注回调
```bash
curl -X POST http://localhost:3000/callback \
  -H "Content-Type: application/json" \
  -d '{
    "json": "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\\n内容：辉耀宝箱*100+帝国之坚*1\"}",
    "sign": "B99E15886D7DA23A55492B883CCB73D3",
    "aopic": "524288",
    "timestamp": "1754295430",
    "fromPlatform": "TbAlds"
  }'
```

## 📊 监控界面

启动后访问以下地址：
- **主界面**: http://localhost:3000 - 查看请求记录
- **订单列表**: http://localhost:3000/orders - 查看订单状态
- **健康检查**: http://localhost:3000/health - 系统状态

## 🔍 签名测试

运行签名测试脚本：
```bash
node test_signature.js
```

这会显示：
- API调用签名生成过程
- 用于验证我们的签名算法是否正确

## ⚠️ 重要说明

1. **签名验证**: 当前跳过回调签名验证，因为需要平台特定的验证密钥
2. **模拟发货**: 未配置AccessToken时会模拟发货成功
3. **生产部署**: 配置正确的AccessToken后即可实际发货

## 📞 下一步

1. 获取商家授权的AccessToken
2. 配置生产环境的数据库
3. 部署到服务器并配置域名
4. 在Agiso后台设置回调URL
5. 开始接收真实订单！

---

🎉 系统已准备就绪，只需配置AccessToken即可开始使用！ 