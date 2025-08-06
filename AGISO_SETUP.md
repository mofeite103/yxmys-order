# Agiso平台订单自动处理系统配置指南

## 📋 前置准备

### 1. 开发者申请AppId
1. 登录Agiso开发者后台：https://open.agiso.com/#/my/application/app-list
2. 申请AppId和AppSecret
3. 配置推送URL为你的服务器地址：`http://your-domain.com/callback`
4. 记录下AppId和AppSecret

### 2. 商家授权
商家需要将AppId授权给开发者，有两种方式：

**方式一：手动授权**
1. 访问：https://alds.agiso.com/aldstb/#/Open/Authorize
2. 输入开发者提供的AppId
3. 勾选相应权限
4. 获取AccessToken并提供给开发者

**方式二：自动授权**
1. 访问：https://alds.agiso.com/authorize.aspx?appId={你的AppId}&state=2233
2. 完成授权流程

## ⚙️ 系统配置

### 1. 环境变量配置
复制环境变量模板：
```bash
cp env-example.txt .env
```

编辑`.env`文件：
```env
# 服务器配置
PORT=3000

# MySQL 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=yxmys_order

# Agiso平台配置
ACCESS_TOKEN=商家授权后获得的AccessToken
APP_SECRET=申请AppId时获得的AppSecret
AUTO_SHIP_URL=http://gw.api.agiso.com/alds/Trade/AldsProcessTrades

# 环境模式
NODE_ENV=production  # 生产环境启用签名验证
```

### 2. 数据库设置
```sql
-- 创建数据库
CREATE DATABASE yxmys_order CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 或者运行初始化脚本
mysql -u root -p < setup.sql
```

## 🚀 启动系统

### 开发环境
```bash
npm install
npm run dev
```

### 生产环境
```bash
npm install --production
npm run build
npm start
```

## 📞 回调配置

### 1. 在Agiso后台配置推送URL
推送URL设置为：`http://your-domain.com/callback`

### 2. 回调类型说明
- **下单回调** (aopic: 2097152)：买家下单时触发
- **改备注回调** (aopic: 524288)：卖家修改备注时触发

## 🔧 订单处理流程

### 1. 系统工作流程
```
1. 买家下单 → 系统接收下单回调
2. 卖家改备注 → 系统接收改备注回调  
3. 两个回调都完成 → 自动解析备注信息
4. 调用Agiso发货API → 完成自动发货
```

### 2. 备注格式要求
卖家备注必须包含以下格式：
```
UID：用户游戏ID
内容：具体商品内容
```

示例：
```
UID：654dfasadf88562adfefa
内容：辉耀宝箱*100+帝国之坚*1
```

### 3. API接口说明

| 接口 | 功能 | 说明 |
|------|------|------|
| `POST /callback` | 接收订单回调 | Agiso平台推送回调到此接口 |
| `GET /orders` | 查看订单列表 | 分页查看所有订单记录 |
| `GET /` | 查看请求日志 | 查看所有回调请求记录 |
| `GET /health` | 健康检查 | 检查服务和数据库状态 |

## 🧪 测试

### 1. 测试下单回调
```bash
curl -X POST http://localhost:3000/callback \
  -H "Content-Type: application/json" \
  -H "AccessToken: your_access_token" \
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
  -H "AccessToken: your_access_token" \
  -d '{
    "json": "{\"Tid\":4667065167300393304,\"TidStr\":\"4667065167300393304\",\"Oid\":4667065167300393304,\"OidStr\":\"4667065167300393304\",\"SellerNick\":\"asda5d600\",\"BuyerNick\":\"诚**\",\"BuyerOpenUid\":\"AAEH_gqxAAShiml5geqkEzFm\",\"SellerOpenUid\":\"AAHS_gqxAAShiml5gerWwku2\",\"SellerFlag\":0,\"SellerMemo\":\"UID：654dfasadf88562adfefa\\n内容：辉耀宝箱*100+帝国之坚*1\"}",
    "sign": "B99E15886D7DA23A55492B883CCB73D3",
    "aopic": "524288",
    "timestamp": "1754295430",
    "fromPlatform": "TbAlds"
  }'
```

## 🔒 安全说明

### 1. 签名验证
- 生产环境自动启用签名验证
- 开发环境可跳过签名验证
- 使用MD5算法验证回调真实性

### 2. 签名算法
```
1. 参数按ASCII码排序
2. 拼接：APP_SECRET + 排序参数 + APP_SECRET  
3. MD5加密转小写
```

## 📊 监控和日志

### 1. 控制台日志
系统会输出详细的处理日志：
```
📞 收到订单回调
📦 订单数据解析  
💾 数据库更新
🎯 开始自动发货
✅ 发货完成
```

### 2. 数据库记录
- `request_logs` 表：记录所有回调请求
- `orders` 表：记录订单处理状态

### 3. Web界面
访问 `http://localhost:3000` 查看：
- 请求记录列表
- 订单处理状态
- 系统健康状态

## ❗ 常见问题

### 1. 签名验证失败
- 检查APP_SECRET配置是否正确
- 确认参数格式和编码
- 查看控制台签名对比日志

### 2. 发货失败
- 检查ACCESS_TOKEN是否有效
- 确认订单状态是否正确
- 查看Agiso API响应信息

### 3. 备注解析失败
- 检查备注格式是否符合要求
- 确认包含UID和内容字段
- 查看控制台解析日志

## 📞 技术支持

如有问题，请查看：
1. 控制台日志输出
2. 数据库记录状态  
3. Agiso平台文档：https://open.agiso.com/document/
4. 系统健康检查：`GET /health` 