# 🐛 VSCode 调试指南

## 📋 调试配置说明

### 🚀 启动开发服务器
- **配置名**: `🚀 启动开发服务器`
- **用途**: 直接调试TypeScript源码，支持热重载
- **特点**: 
  - 使用ts-node直接运行TypeScript
  - 包含环境变量配置
  - 支持断点调试
  - 自动重启功能

### 🔍 调试编译后代码
- **配置名**: `🔍 调试编译后代码`
- **用途**: 调试编译后的JavaScript代码
- **特点**:
  - 自动构建项目
  - 使用源码映射
  - 适合生产环境调试

### 🧪 调试测试脚本
- **配置名**: `🧪 调试测试脚本`
- **用途**: 调试签名验证等测试脚本
- **适用**: 调试`test_callback_signature.js`等文件

### 📡 附加到运行进程
- **配置名**: `📡 附加到运行进程`
- **用途**: 附加到已运行的Node.js进程
- **使用**: 先启动进程 `node --inspect=9229 dist/index.js`

### 🔧 调试特定文件
- **配置名**: `🔧 调试特定文件`
- **用途**: 调试当前打开的TypeScript文件
- **使用**: 打开文件后直接运行此配置

## 🛠️ 任务配置说明

### npm 任务
- **npm: build** - 构建项目
- **npm: dev** - 启动开发服务器
- **npm: watch** - 监视模式启动

### TypeScript 任务
- **TypeScript: 监视** - TypeScript编译器监视模式

### 自定义任务
- **测试签名算法** - 运行签名验证测试
- **清理构建** - 删除dist目录

## 🎯 调试使用方法

### 1. 快速开始调试
1. 按 `F5` 或 `Ctrl+F5`
2. 选择 `🚀 启动开发服务器`
3. 在代码中设置断点
4. 发送请求测试

### 2. 调试回调处理
1. 在 `src/index.ts` 的回调处理函数设置断点
2. 启动调试服务器
3. 使用以下命令发送测试回调：
```bash
curl -X POST http://localhost:3000/callback \
  -H "Content-Type: application/json" \
  -d '{
    "json": "{}",
    "sign": "test",
    "aopic": "2097152",
    "timestamp": "1754295363",
    "fromPlatform": "TbAlds"
  }'
```

### 3. 调试签名算法
1. 选择 `🧪 调试测试脚本` 配置
2. 在 `test_callback_signature.js` 中设置断点
3. 启动调试查看签名计算过程

### 4. 调试数据库操作
1. 在 `src/database.ts` 相关方法设置断点
2. 启动调试服务器
3. 触发数据库操作查看执行过程

## 🔧 环境变量配置

调试配置会自动加载环境变量：
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=yxmys_order
APP_SECRET=xd8upfycnwb8uxk7tmypx3aam9yefppr
ACCESS_TOKEN=your_access_token
```

## 📝 调试技巧

### 1. 条件断点
- 右键断点 → 编辑断点 → 添加条件
- 例如：`req.body.aopic === '2097152'`

### 2. 日志断点
- 右键断点 → 编辑断点 → 勾选"日志消息"
- 输出变量值而不停止执行

### 3. 观察表达式
- 在调试面板添加观察表达式
- 监控变量值变化

### 4. 调用堆栈
- 查看函数调用链
- 理解代码执行流程

## 🚨 常见问题

### 1. 无法命中断点
- 检查源码映射是否正确
- 确认TypeScript编译正常
- 重启调试会话

### 2. 环境变量未生效
- 检查`.env`文件是否存在
- 确认配置文件路径正确
- 重启VSCode

### 3. 端口冲突
- 修改`PORT`环境变量
- 或停止其他占用端口的服务

### 4. 数据库连接失败
- 检查MySQL服务是否启动
- 确认数据库配置正确
- 查看数据库连接日志

## 🔗 相关文件

- `.vscode/launch.json` - 调试配置
- `.vscode/tasks.json` - 任务配置  
- `.vscode/settings.json` - 工作区设置
- `.vscode/extensions.json` - 推荐扩展
- `.env` - 环境变量配置

## 📖 扩展建议

推荐安装以下VSCode扩展以获得更好的调试体验：
- **TypeScript Next** - 最新TypeScript支持
- **Error Lens** - 行内错误显示
- **Thunder Client** - API测试工具
- **SQLTools** - 数据库管理工具
- **Git Graph** - Git历史可视化

---

💡 **提示**: 使用 `Ctrl+Shift+P` 打开命令面板，搜索"Debug"可以快速访问调试相关功能。 