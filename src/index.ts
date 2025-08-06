import express, { Request, Response } from 'express';
import { Database } from './database';
import { OrderService } from './orderService';
import { PaginatedResult, RequestInfo } from './types';

const app = express();
const PORT = process.env.PORT || 3000;
const database = new Database();
const orderService = new OrderService();

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 获取客户端真实IP地址的辅助函数
function getClientIP(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'] as string;
  const realIP = req.headers['x-real-ip'] as string;

  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || '';
  }
  if (realIP) {
    return realIP;
  }
  return req.socket.remoteAddress || '';
}

// 生成请求记录HTML页面的函数
function generateRequestListHTML(result: PaginatedResult, currentPage: number, limit: number): string {
  const { data, pagination } = result;

  // 格式化时间
  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // 格式化JSON数据
  const formatJSON = (jsonData: any) => {
    if (!jsonData) return '无';
    if (typeof jsonData === 'string') {
      try {
        jsonData = JSON.parse(jsonData);
      } catch {
        return jsonData;
      }
    }
    return JSON.stringify(jsonData, null, 2);
  };

  // 生成分页导航
  const generatePagination = () => {
    let paginationHTML = '<div class="pagination">';

    // 上一页
    if (pagination.hasPrev) {
      paginationHTML += `<a href="/?page=${currentPage - 1}&limit=${limit}" class="page-link">« 上一页</a>`;
    }

    // 页码
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(pagination.totalPages, currentPage + 2);

    if (startPage > 1) {
      paginationHTML += `<a href="/?page=1&limit=${limit}" class="page-link">1</a>`;
      if (startPage > 2) paginationHTML += `<span class="page-ellipsis">...</span>`;
    }

    for (let i = startPage; i <= endPage; i++) {
      if (i === currentPage) {
        paginationHTML += `<span class="page-link current">${i}</span>`;
      } else {
        paginationHTML += `<a href="/?page=${i}&limit=${limit}" class="page-link">${i}</a>`;
      }
    }

    if (endPage < pagination.totalPages) {
      if (endPage < pagination.totalPages - 1) paginationHTML += `<span class="page-ellipsis">...</span>`;
      paginationHTML += `<a href="/?page=${pagination.totalPages}&limit=${limit}" class="page-link">${pagination.totalPages}</a>`;
    }

    // 下一页
    if (pagination.hasNext) {
      paginationHTML += `<a href="/?page=${currentPage + 1}&limit=${limit}" class="page-link">下一页 »</a>`;
    }

    paginationHTML += '</div>';
    return paginationHTML;
  };

  // 生成表格行
  const generateTableRows = () => {
    if (data.length === 0) {
      return '<tr><td colspan="8" style="text-align: center; color: #6c757d;">暂无请求记录</td></tr>';
    }

    return data.map((record: any) => `
      <tr>
        <td>${record.id}</td>
        <td>${formatDate(record.timestamp)}</td>
        <td><span class="method-badge method-${record.method.toLowerCase()}">${record.method}</span></td>
        <td class="url-cell" title="${record.url}">${record.url}</td>
        <td>
          <details>
            <summary>查看参数</summary>
            <pre>${formatJSON(record.query_params)}</pre>
          </details>
        </td>
        <td class="user-agent-cell" title="${record.user_agent || '未知'}">${record.user_agent || '未知'}</td>
        <td>${record.ip_address || '未知'}</td>
        <td>${record.host || '未知'}</td>
      </tr>
    `).join('');
  };

  return `
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>请求记录 - 订单服务器</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8f9fa; color: #333; }
        .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
        .header { background: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px; }
        h1 { color: #2c3e50; margin-bottom: 10px; }
        .stats { display: flex; gap: 20px; margin-top: 15px; }
        .stat-item { background: #e3f2fd; padding: 10px 15px; border-radius: 6px; }
        .stat-value { font-size: 18px; font-weight: bold; color: #1976d2; }
        .stat-label { font-size: 12px; color: #666; }
        .controls { background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px; }
        .controls label { margin-right: 10px; }
        .controls select, .controls button { padding: 6px 12px; margin-right: 10px; border: 1px solid #ddd; border-radius: 4px; }
        .table-container { background: #fff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow: hidden; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px 8px; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; font-weight: 600; color: #495057; position: sticky; top: 0; }
        tr:hover { background: #f8f9fa; }
        .method-badge { padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; }
        .method-get { background: #d4edda; color: #155724; }
        .method-post { background: #d1ecf1; color: #0c5460; }
        .method-put { background: #fff3cd; color: #856404; }
        .method-delete { background: #f8d7da; color: #721c24; }
        .url-cell { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .user-agent-cell { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        details { cursor: pointer; }
        summary { color: #007bff; }
        pre { background: #f8f9fa; padding: 8px; border-radius: 4px; font-size: 12px; max-height: 100px; overflow-y: auto; }
        .pagination { margin: 20px 0; text-align: center; }
        .page-link { display: inline-block; padding: 8px 12px; margin: 0 2px; border: 1px solid #dee2e6; border-radius: 4px; color: #007bff; text-decoration: none; }
        .page-link:hover { background: #e9ecef; }
        .page-link.current { background: #007bff; color: white; border-color: #007bff; }
        .page-ellipsis { padding: 8px 4px; color: #6c757d; }
        .footer { text-align: center; padding: 20px; color: #6c757d; }
        .api-links { margin-top: 15px; }
        .api-link { display: inline-block; margin-right: 15px; padding: 6px 12px; background: #e3f2fd; color: #1976d2; text-decoration: none; border-radius: 4px; font-size: 14px; }
        .api-link:hover { background: #bbdefb; }
             </style>
       <script>
         function testPostCallback() {
           const data = {
             test: 'POST请求',
             timestamp: Date.now(),
             userId: 'user123',
             action: 'test_post_callback',
             data: { message: 'Hello from POST' }
           };
           
           fetch('/callback?source=html_page', {
             method: 'POST',
             headers: {
               'Content-Type': 'application/json'
             },
             body: JSON.stringify(data)
           })
           .then(response => response.json())
           .then(result => {
             alert('POST请求成功!\\n\\n' + JSON.stringify(result, null, 2));
             window.location.reload();
           })
           .catch(error => {
             alert('请求失败: ' + error.message);
           });
         }
       </script>
     </head>
     <body>
      <div class="container">
        <div class="header">
          <h1>🚀 订单服务器 - 请求记录</h1>
          <div class="stats">
            <div class="stat-item">
              <div class="stat-value">${pagination.totalItems}</div>
              <div class="stat-label">总记录数</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${pagination.currentPage}</div>
              <div class="stat-label">当前页</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${pagination.totalPages}</div>
              <div class="stat-label">总页数</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${limit}</div>
              <div class="stat-label">每页条数</div>
            </div>
          </div>
                     <div class="api-links">
             <a href="/callback?test=true&timestamp=${Date.now()}" class="api-link">🔗 测试GET回调</a>
             <a href="/health" class="api-link">💚 健康检查</a>
             <a href="/?page=1&limit=5" class="api-link">📊 每页5条</a>
             <a href="/?page=1&limit=20" class="api-link">📊 每页20条</a>
             <button onclick="testPostCallback()" class="api-link" style="border:none;cursor:pointer;">📤 测试POST回调</button>
           </div>
        </div>

        <div class="controls">
          <label>快速跳转:</label>
          <select onchange="window.location.href='/?page='+this.value+'&limit=${limit}'">
            ${Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(page =>
    `<option value="${page}" ${page === currentPage ? 'selected' : ''}>第 ${page} 页</option>`
  ).join('')}
          </select>
          
          <label>每页条数:</label>
          <select onchange="window.location.href='/?page=1&limit='+this.value">
            ${[5, 10, 20, 50].map(size =>
    `<option value="${size}" ${size === limit ? 'selected' : ''}>${size} 条</option>`
  ).join('')}
          </select>
          
          <button onclick="window.location.reload()">🔄 刷新</button>
        </div>

        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>时间</th>
                <th>方法</th>
                <th>URL</th>
                <th>查询参数</th>
                <th>User-Agent</th>
                <th>IP地址</th>
                <th>主机</th>
              </tr>
            </thead>
            <tbody>
              ${generateTableRows()}
            </tbody>
          </table>
        </div>

        ${generatePagination()}

                 <div class="footer">
           <p>订单服务器 | 实时显示回调请求记录 | <a href="/callback?demo=true">GET测试</a> | <a href="#" onclick="testPostCallback(); return false;">POST测试</a></p>
         </div>
      </div>
    </body>
    </html>
  `;
}

// 根路径 - 查询数据库中的请求记录，使用HTML渲染
app.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    // 验证分页参数
    if (page < 1) {
      return res.status(400).send(`
        <html>
          <head><title>错误 - YXMYS 订单服务器</title></head>
          <body style="font-family: Arial, sans-serif; margin: 40px;">
            <h1 style="color: #dc3545;">参数错误</h1>
            <p>页码必须大于 0</p>
            <a href="/" style="color: #007bff;">返回首页</a>
          </body>
        </html>
      `);
    }

    if (limit < 1 || limit > 100) {
      return res.status(400).send(`
        <html>
          <head><title>错误 - YXMYS 订单服务器</title></head>
          <body style="font-family: Arial, sans-serif; margin: 40px;">
            <h1 style="color: #dc3545;">参数错误</h1>
            <p>每页条数必须在 1-100 之间</p>
            <a href="/" style="color: #007bff;">返回首页</a>
          </body>
        </html>
      `);
    }

    const result = await database.getRequestsWithPagination(page, limit);

    // 生成HTML页面
    const html = generateRequestListHTML(result, page, limit);
    return res.send(html);

  } catch (error) {
    console.error('获取请求记录时出错:', error);
    const errorHTML = `
      <html>
        <head><title>服务器错误 - YXMYS 订单服务器</title></head>
        <body style="font-family: Arial, sans-serif; margin: 40px;">
          <h1 style="color: #dc3545;">服务器错误</h1>
          <p>获取请求记录时发生错误: ${error instanceof Error ? error.message : '未知错误'}</p>
          <a href="/" style="color: #007bff;">返回首页</a>
        </body>
      </html>
    `;
    return res.status(500).send(errorHTML);
  }
});

// GET /callback - 记录请求信息到数据库
app.get('/callback', async (req: Request, res: Response) => {
  try {
    const requestInfo: RequestInfo = {
      method: req.method,
      url: req.originalUrl,
      queryParams: req.query,
      headers: req.headers as Record<string, string>,
      userAgent: req.get('User-Agent'),
      ipAddress: getClientIP(req),
      host: req.get('Host')
    };

    const id = await database.saveRequestInfo(requestInfo);

    return res.status(200).json({
      success: true,
      message: '请求信息已成功保存到数据库',
      data: {
        id,
        timestamp: new Date().toISOString(),
        requestInfo: {
          method: requestInfo.method,
          url: requestInfo.url,
          queryParams: requestInfo.queryParams,
          userAgent: requestInfo.userAgent,
          ipAddress: requestInfo.ipAddress,
          host: requestInfo.host
        }
      }
    });
  } catch (error) {
    console.error('处理请求时出错:', error);
    return res.status(500).json({
      success: false,
      message: '保存请求信息时发生错误',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// POST /callback - 处理订单回调（下单和改备注）
app.post('/callback', async (req: Request, res: Response) => {
  try {
    console.log('\n📞 收到订单回调:', {
      body: req.body,
      headers: {
        'content-type': req.get('Content-Type')
      }
    });

    // 先记录请求日志
    const requestInfo: RequestInfo = {
      method: req.method,
      url: req.originalUrl,
      queryParams: req.body || {},
      headers: req.headers as Record<string, string>,
      userAgent: req.get('User-Agent'),
      ipAddress: getClientIP(req),
      host: req.get('Host')
    };
    await database.saveRequestInfo(requestInfo);

    // 检查是否为订单回调 - 从POST body中获取参数
    const callbackData = req.body;
    if (!callbackData || !callbackData.json || !callbackData.aopic || !callbackData.timestamp || !callbackData.sign) {
      console.log('❌ 缺少必要的回调参数');
      return res.status(400).json({
        success: false,
        message: '缺少必要的回调参数',
        error: 'Missing required callback parameters (json, aopic, timestamp, sign)'
      });
    }

    console.log('📋 回调参数:');
    console.log('- aopic:', callbackData.aopic);
    console.log('- timestamp:', callbackData.timestamp);
    console.log('- fromPlatform:', callbackData.fromPlatform || '无');
    console.log('- json长度:', callbackData.json.length);

    // 验证回调数据签名
    console.log('🔐 开始回调数据签名验证...');

    const postData = { json: callbackData.json };
    const signParams = {
      timestamp: callbackData.timestamp,
      sign: callbackData.sign
    };

    const isCallbackSignatureValid = orderService.verifyCallbackSignature(postData, signParams);

    if (!isCallbackSignatureValid) {
      console.log('❌ 回调数据签名验证失败，拒绝处理');
      return res.status(401).json({
        success: false,
        message: '回调数据签名验证失败',
        error: 'Invalid callback signature'
      });
    }

    console.log('✅ 回调数据签名验证通过');
    console.log('🎯 签名验证完成，开始处理订单逻辑...');

    // 解析订单数据
    const orderData = orderService.parseOrderData(callbackData.json);

    // 获取订单ID字符串，优先使用TidStr，否则使用Tid的字符串形式
    const tid = orderData.TidStr ||
      (typeof orderData.Tid === 'string' ? orderData.Tid : orderData.Tid.toString());

    console.log('📦 订单数据:', {
      tid: tid,
      tidOriginal: orderData.Tid,
      tidType: typeof orderData.Tid,
      tidStr: orderData.TidStr,
      aopic: callbackData.aopic,
      buyerNick: orderData.BuyerNick
    });

    // 判断回调类型并处理
    const isOrderCallback = orderService.isOrderCallback(callbackData.aopic);
    const isMemoCallback = orderService.isMemoCallback(callbackData.aopic);

    if (!isOrderCallback && !isMemoCallback) {
      console.log('⚠️ 未知的回调类型:', callbackData.aopic);
      return res.status(200).json({
        success: true,
        message: '未知回调类型已记录'
      });
    }

    // 创建或更新订单
    const orderRecord = await database.createOrUpdateOrder(tid, orderData, isOrderCallback);

    console.log('💾 订单记录更新:', {
      tid: orderRecord.tid,
      orderReceived: orderRecord.order_received,
      memoReceived: orderRecord.memo_received,
      shipped: orderRecord.shipped
    });

    // 检查订单是否完成（下单和改备注都已接收）
    if (orderRecord.order_received && orderRecord.memo_received && !orderRecord.shipped) {
      console.log('🎯 订单完成，开始自动发货流程...');

      // 获取完整的订单信息
      const completeOrder = await database.getOrderByTid(tid);
      if (completeOrder && completeOrder.seller_memo) {

        // 处理完成的订单
        const shipResult = await orderService.processCompleteOrder(
          orderData,
          completeOrder.seller_memo
        );

        if (shipResult) {
          // 标记为已发货
          await database.markOrderAsShipped(tid);
          console.log('✅ 订单发货完成！');
        }
      }
    } else if (isOrderCallback) {
      console.log('📝 下单回调已接收，等待改备注回调...');
    } else if (isMemoCallback) {
      console.log('📝 改备注回调已接收，等待下单回调...');
    }

    return res.status(200).json({
      success: true,
      message: '订单回调处理成功',
      data: {
        tid: tid,
        callbackType: isOrderCallback ? 'order' : 'memo',
        orderComplete: orderRecord.order_received && orderRecord.memo_received,
        shipped: orderRecord.shipped
      }
    });

  } catch (error) {
    console.error('❌ 处理订单回调时出错:', error);
    return res.status(500).json({
      success: false,
      message: '处理回调时发生错误',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 查看订单列表
app.get('/orders', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await database.getOrdersWithPagination(page, limit);

    return res.status(200).json({
      success: true,
      message: '成功获取订单记录',
      ...result
    });
  } catch (error) {
    console.error('获取订单记录时出错:', error);
    return res.status(500).json({
      success: false,
      message: '获取订单记录时发生错误',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 健康检查接口
app.get('/health', async (req: Request, res: Response) => {
  try {
    const dbStatus = await database.testConnection();
    return res.status(dbStatus ? 200 : 503).json({
      status: dbStatus ? 'healthy' : 'unhealthy',
      database: dbStatus ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(503).json({
      status: 'unhealthy',
      database: 'error',
      error: error instanceof Error ? error.message : '未知错误',
      timestamp: new Date().toISOString()
    });
  }
});

// 404 处理
app.use('*', (req: Request, res: Response) => {
  return res.status(404).json({
    success: false,
    message: '接口未找到',
    availableEndpoints: {
      'GET /': '查询请求记录（支持分页）- 参数: ?page=1&limit=10',
      'GET /callback': '简单回调测试（查询参数）',
      'POST /callback': '订单回调处理（下单+改备注自动发货）',
      'GET /orders': '查询订单记录（支持分页）- 参数: ?page=1&limit=10',
      'GET /health': '健康检查'
    }
  });
});

// 错误处理中间件
app.use((err: Error, req: Request, res: Response, next: any) => {
  console.error('服务器错误:', err);
  return res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: err.message
  });
});

// 启动服务器
const server = app.listen(PORT, () => {
  console.log(`\n🚀 订单自动处理服务器已启动！`);
  console.log(`📍 地址: http://localhost:${PORT}`);
  console.log(`📊 查询记录: http://localhost:${PORT}/?page=1&limit=10`);
  console.log(`📦 订单列表: http://localhost:${PORT}/orders?page=1&limit=10`);
  console.log(`🔗 GET回调: http://localhost:${PORT}/callback?param=value`);
  console.log(`📤 订单回调: http://localhost:${PORT}/callback (下单+改备注自动发货)`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
  console.log(`\n📋 数据库配置:`);
  console.log(`   主机: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`   端口: ${process.env.DB_PORT || '3306'}`);
  console.log(`   数据库: ${process.env.DB_NAME || 'yxmys_order'}`);
  console.log(`\n🔧 订单处理流程:`);
  console.log(`   1. 接收下单回调 (aopic: 2097152)`);
  console.log(`   2. 接收改备注回调 (aopic: 524288)`);
  console.log(`   3. 自动解析备注信息 (UID + 内容)`);
  console.log(`   4. 调用自动发货接口`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('\n正在关闭服务器...');
  server.close(async () => {
    console.log('HTTP 服务器已关闭');
    try {
      await database.close();
      console.log('数据库连接已关闭');
    } catch (error) {
      console.error('关闭数据库时出错:', error);
    }
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n正在关闭服务器...');
  server.close(async () => {
    console.log('HTTP 服务器已关闭');
    try {
      await database.close();
      console.log('数据库连接已关闭');
    } catch (error) {
      console.error('关闭数据库时出错:', error);
    }
    process.exit(0);
  });
}); 