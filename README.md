# YXMYS 订单服务器

一个使用 TypeScript + Express + Knex + MySQL 构建的 HTTP 服务器，提供回调接口记录请求信息和分页查询功能。

## 功能特性

- ✅ **TypeScript** 编写，类型安全
- ✅ **Express.js** 框架，性能稳定  
- ✅ **Knex.js** 查询构建器，优雅的数据库操作
- ✅ **MySQL** 数据库，企业级存储
- ✅ **分页查询** 支持，高效数据展示
- ✅ **自动记录** 请求信息（参数、headers、IP等）
- ✅ **健康检查** 接口，监控服务状态
- ✅ **优雅关闭** 机制，安全停止服务

## 快速开始

### 1. 环境准备

确保已安装 MySQL 数据库，并创建数据库：

```sql
CREATE DATABASE yxmys_order CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. 配置环境变量

复制环境变量模板并配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接信息：

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=yxmys_order
```

### 3. 安装依赖

```bash
npm install
```

### 4. 启动服务

**开发模式：**
```bash
npm run dev
```

**生产模式：**
```bash
npm run build
npm start
```

## API 接口

### 📊 查询请求记录（支持分页）
- **GET /** - 获取所有请求记录，支持分页

**参数：**
- `page` (可选): 页码，默认 1
- `limit` (可选): 每页条数，默认 10，最大 100

**示例：**
```
GET /?page=1&limit=20
GET /?page=2&limit=5
```

**响应格式：**
```json
{
  "success": true,
  "message": "成功获取请求记录",
  "data": [...],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 48,
    "itemsPerPage": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### 🔗 回调接口（记录请求信息）
- **GET /callback** - 记录当前请求信息到数据库

**支持任意查询参数，将自动记录：**
- 请求方法、URL、查询参数
- 请求头信息、User-Agent
- 客户端真实 IP 地址
- 主机信息、时间戳

**示例：**
```
GET /callback?order_id=123&status=paid&amount=199.00
GET /callback?user_id=456&action=login&platform=mobile
```

### 💚 健康检查
- **GET /health** - 检查服务和数据库连接状态

## 数据库结构

MySQL 数据库表 `request_logs`：

| 字段 | 类型 | 说明 | 索引 |
|------|------|------|------|
| id | INT(11) AUTO_INCREMENT | 主键 | PRIMARY |
| timestamp | TIMESTAMP | 请求时间 | INDEX |
| method | VARCHAR(10) | 请求方法 | INDEX |
| url | TEXT | 请求URL | |
| query_params | JSON | 查询参数 | |
| headers | JSON | 请求头 | |
| user_agent | TEXT | 浏览器标识 | |
| ip_address | VARCHAR(45) | 客户端IP | |
| host | VARCHAR(255) | 主机名 | |

## 项目结构

```
yxmys-order/
├── src/
│   ├── index.ts          # 主服务器文件
│   ├── database.ts       # Knex 数据库操作
│   └── types.ts          # TypeScript 类型定义
├── dist/                 # 编译输出目录
├── migrations/           # 数据库迁移文件
├── seeds/                # 数据库种子文件
├── .env.example          # 环境变量模板
├── knexfile.js           # Knex 配置文件
├── package.json          # 项目配置
├── tsconfig.json         # TypeScript 配置
└── README.md             # 项目文档
```

## 开发脚本

- `npm run dev` - 启动开发服务器（热重载）
- `npm run build` - 构建项目
- `npm start` - 启动生产服务器
- `npm run watch` - 监听文件变化并重启
- `npm run migrate` - 运行数据库迁移
- `npm run migrate:rollback` - 回滚数据库迁移
- `npm run seed` - 运行种子数据

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `PORT` | 服务器端口 | 3000 |
| `DB_HOST` | MySQL 主机地址 | localhost |
| `DB_PORT` | MySQL 端口 | 3306 |
| `DB_USER` | MySQL 用户名 | root |
| `DB_PASSWORD` | MySQL 密码 | 空 |
| `DB_NAME` | 数据库名称 | yxmys_order |

## 使用场景

### 1. 电商订单回调
```
GET /callback?order_id=ORD123&status=paid&amount=299.00&payment_method=alipay
```

### 2. 用户行为追踪
```
GET /callback?user_id=U456&action=view_product&product_id=P789&source=search
```

### 3. API 调用记录
```
GET /callback?api_name=get_user_info&client_id=APP001&version=v1.2
```

### 4. 分页查询记录
```
GET /?page=1&limit=20    # 查看最新20条记录
GET /?page=3&limit=50    # 查看第3页50条记录
```

## 技术栈

- **运行时**: Node.js
- **语言**: TypeScript
- **框架**: Express.js
- **数据库**: MySQL
- **ORM**: Knex.js
- **开发工具**: ts-node, nodemon

## 部署建议

### Docker 部署
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY dist ./dist
EXPOSE 3000
CMD ["npm", "start"]
```

### PM2 部署
```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name yxmys-order
```

## 许可证

MIT 