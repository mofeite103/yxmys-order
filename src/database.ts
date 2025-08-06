import knex, { Knex } from 'knex';
import { RequestInfo, PaginatedResult, OrderRecord } from './types';

export class Database {
  private db: Knex;

  constructor() {
    this.db = knex({
      client: 'mysql2',
      connection: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'Smile@2025',
        database: process.env.DB_NAME || 'yxmys_order'
      },
      pool: {
        min: 2,
        max: 10
      },
      migrations: {
        tableName: 'knex_migrations'
      }
    });
    
    this.initTables();
  }

  private async initTables(): Promise<void> {
    try {
      // 创建请求日志表
      const requestLogsExists = await this.db.schema.hasTable('request_logs');
      if (!requestLogsExists) {
        await this.db.schema.createTable('request_logs', (table) => {
          table.increments('id').primary();
          table.timestamp('timestamp').defaultTo(this.db.fn.now());
          table.string('method', 10).notNullable();
          table.text('url').notNullable();
          table.json('query_params');
          table.json('headers');
          table.text('user_agent');
          table.string('ip_address', 45);
          table.string('host', 255);
          table.index(['timestamp']);
          table.index(['method']);
        });
        console.log('数据库表 request_logs 已创建');
      } else {
        console.log('数据库表 request_logs 已存在');
      }

      // 创建订单表
      const ordersExists = await this.db.schema.hasTable('orders');
      if (!ordersExists) {
        await this.db.schema.createTable('orders', (table) => {
          table.increments('id').primary();
          table.string('tid', 50).notNullable().unique();
          table.json('order_data');
          table.json('memo_data');
          table.boolean('order_received').defaultTo(false);
          table.boolean('memo_received').defaultTo(false);
          table.boolean('shipped').defaultTo(false);
          table.text('seller_memo');
          table.string('buyer_nick', 255);
          table.string('seller_nick', 255);
          table.decimal('payment', 10, 2);
          table.timestamps(true, true);
          table.index(['tid']);
          table.index(['order_received', 'memo_received']);
          table.index(['shipped']);
        });
        console.log('数据库表 orders 已创建');
      } else {
        console.log('数据库表 orders 已存在');
      }
    } catch (error) {
      console.error('初始化数据库表时出错:', error);
      throw error;
    }
  }

  public async saveRequestInfo(requestInfo: RequestInfo): Promise<number> {
    try {
      const result = await this.db('request_logs').insert({
        method: requestInfo.method,
        url: requestInfo.url,
        query_params: JSON.stringify(requestInfo.queryParams),
        headers: JSON.stringify(requestInfo.headers),
        user_agent: requestInfo.userAgent,
        ip_address: requestInfo.ipAddress,
        host: requestInfo.host
      });
      
      const id = Array.isArray(result) ? result[0] as number : result as number;
      console.log(`请求信息已保存，ID: ${id}`);
      return id;
    } catch (error) {
      console.error('保存请求信息时出错:', error);
      throw error;
    }
  }

  public async getRequestsWithPagination(
    page: number = 1, 
    limit: number = 10
  ): Promise<PaginatedResult> {
    try {
      const offset = (page - 1) * limit;
      
      // 获取总数
      const countResult = await this.db('request_logs')
        .count('id as total')
        .first() as { total: number } | undefined;
      
      const total = countResult ? Number(countResult.total) : 0;

      // 获取分页数据
      const requests = await this.db('request_logs')
        .select('*')
        .orderBy('timestamp', 'desc')
        .limit(limit)
        .offset(offset);

      // 解析 JSON 字段
      const parsedRequests = requests.map(req => ({
        ...req,
        query_params: this.safeJsonParse(req.query_params),
        headers: this.safeJsonParse(req.headers)
      }));

      const totalPages = Math.ceil(total / limit);
      
      return {
        data: parsedRequests,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: total,
          itemsPerPage: limit,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('获取分页请求记录时出错:', error);
      throw error;
    }
  }

  public async getAllRequests(): Promise<any[]> {
    try {
      const requests = await this.db('request_logs')
        .select('*')
        .orderBy('timestamp', 'desc');

      return requests.map(req => ({
        ...req,
        query_params: this.safeJsonParse(req.query_params),
        headers: this.safeJsonParse(req.headers)
      }));
    } catch (error) {
      console.error('获取所有请求记录时出错:', error);
      throw error;
    }
  }

  private safeJsonParse(jsonString: string): any {
    try {
      return JSON.parse(jsonString);
    } catch {
      return jsonString;
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      await this.db.raw('SELECT 1');
      console.log('数据库连接测试成功');
      return true;
    } catch (error) {
      console.error('数据库连接测试失败:', error);
      return false;
    }
  }

  // 订单管理方法
  public async createOrUpdateOrder(tid: string, orderData: any, isOrderCallback: boolean): Promise<OrderRecord> {
    try {
      const existing = await this.db('orders').where('tid', tid).first();
      
      if (existing) {
        // 更新现有订单
        const updateData: any = {
          updated_at: this.db.fn.now()
        };
        
        if (isOrderCallback) {
          updateData.order_data = JSON.stringify(orderData);
          updateData.order_received = true;
          updateData.buyer_nick = orderData.BuyerNick;
          updateData.seller_nick = orderData.SellerNick;
          updateData.payment = orderData.Payment;
        } else {
          updateData.memo_data = JSON.stringify(orderData);
          updateData.memo_received = true;
          updateData.seller_memo = orderData.SellerMemo;
        }
        
        await this.db('orders').where('tid', tid).update(updateData);
        return await this.db('orders').where('tid', tid).first();
      } else {
        // 创建新订单
        const newOrder: any = {
          tid,
          order_received: isOrderCallback,
          memo_received: !isOrderCallback,
          shipped: false
        };
        
        if (isOrderCallback) {
          newOrder.order_data = JSON.stringify(orderData);
          newOrder.buyer_nick = orderData.BuyerNick;
          newOrder.seller_nick = orderData.SellerNick;
          newOrder.payment = orderData.Payment;
        } else {
          newOrder.memo_data = JSON.stringify(orderData);
          newOrder.seller_memo = orderData.SellerMemo;
        }
        
        const [id] = await this.db('orders').insert(newOrder);
        return await this.db('orders').where('id', id).first();
      }
    } catch (error) {
      console.error('创建或更新订单时出错:', error);
      throw error;
    }
  }

  public async getOrderByTid(tid: string): Promise<OrderRecord | null> {
    try {
      return await this.db('orders').where('tid', tid).first() || null;
    } catch (error) {
      console.error('获取订单时出错:', error);
      throw error;
    }
  }

  public async markOrderAsShipped(tid: string): Promise<void> {
    try {
      await this.db('orders').where('tid', tid).update({
        shipped: true,
        updated_at: this.db.fn.now()
      });
    } catch (error) {
      console.error('标记订单为已发货时出错:', error);
      throw error;
    }
  }

  public async getOrdersWithPagination(page: number = 1, limit: number = 10): Promise<PaginatedResult> {
    try {
      const offset = (page - 1) * limit;
      
      const countResult = await this.db('orders')
        .count('id as total')
        .first() as { total: number } | undefined;
      
      const total = countResult ? Number(countResult.total) : 0;

      const orders = await this.db('orders')
        .select('*')
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      const parsedOrders = orders.map((order: any) => ({
        ...order,
        order_data: this.safeJsonParse(order.order_data),
        memo_data: this.safeJsonParse(order.memo_data)
      }));

      const totalPages = Math.ceil(total / limit);
      
      return {
        data: parsedOrders,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: total,
          itemsPerPage: limit,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('获取分页订单记录时出错:', error);
      throw error;
    }
  }

  public async close(): Promise<void> {
    try {
      await this.db.destroy();
      console.log('数据库连接已关闭');
    } catch (error) {
      console.error('关闭数据库连接时出错:', error);
      throw error;
    }
  }
} 