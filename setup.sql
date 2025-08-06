-- YXMYS 订单服务器数据库初始化脚本
-- 在 MySQL 中运行此脚本来设置数据库和表

-- 创建数据库（如果不存在）
CREATE DATABASE IF NOT EXISTS yxmys_order 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE yxmys_order;

-- 创建请求日志表
CREATE TABLE IF NOT EXISTS request_logs (
  id INT(11) NOT NULL AUTO_INCREMENT,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  method VARCHAR(10) NOT NULL,
  url TEXT NOT NULL,
  query_params JSON,
  headers JSON,
  user_agent TEXT,
  ip_address VARCHAR(45),
  host VARCHAR(255),
  PRIMARY KEY (id),
  INDEX idx_timestamp (timestamp),
  INDEX idx_method (method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入一些示例数据（可选）
INSERT INTO request_logs (method, url, query_params, headers, user_agent, ip_address, host) VALUES
('GET', '/callback?order_id=ORD001&status=paid&amount=299.00', '{"order_id":"ORD001","status":"paid","amount":"299.00"}', '{"host":"localhost:3000","user-agent":"Mozilla/5.0"}', 'Mozilla/5.0', '127.0.0.1', 'localhost:3000'),
('GET', '/callback?user_id=U123&action=login', '{"user_id":"U123","action":"login"}', '{"host":"localhost:3000","user-agent":"PostmanRuntime/7.32.3"}', 'PostmanRuntime/7.32.3', '127.0.0.1', 'localhost:3000'),
('GET', '/callback?api_name=get_products&limit=10', '{"api_name":"get_products","limit":"10"}', '{"host":"localhost:3000","user-agent":"curl/7.81.0"}', 'curl/7.81.0', '127.0.0.1', 'localhost:3000');

-- 显示表结构
DESCRIBE request_logs;

-- 显示示例数据
SELECT 
  id,
  timestamp,
  method,
  url,
  JSON_PRETTY(query_params) as query_params,
  user_agent,
  ip_address
FROM request_logs 
ORDER BY timestamp DESC 
LIMIT 5; 