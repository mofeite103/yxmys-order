import crypto from 'crypto';
import { OrderInfo } from './types';

// 配置信息
const ACCESS_TOKEN = process.env.ACCESS_TOKEN || 'TbAldsbwsh7dngs975v93nf35g7tyht3ku9ysdw3ysnf73h7ezr';
const APP_SECRET = process.env.APP_SECRET || 'xd8upfycnwb8uxk7tmypx3aam9yefppr';
const AUTO_SHIP_URL = process.env.AUTO_SHIP_URL || 'http://gw.api.agiso.com/alds/Trade/AldsProcessTrades';

// 回调类型常量
export const CALLBACK_TYPES = {
  ORDER_CREATED: '2097152',    // 下单回调
  MEMO_UPDATED: '524288'       // 改备注回调
};

export class OrderService {

  /**
   * 验证回调签名（使用正确的回调签名算法）
   * 算法：AppSecret + "json" + JSON字符串 + "timestamp" + timestamp值 + AppSecret
   */
  public verifyCallbackSignature(postData: { json: string }, urlParams: { timestamp: string; sign: string }): boolean {
    try {
      console.log('\n🔐 开始回调签名验证...');

      // 获取json数据（通常是字符串形式）
      const jsonString = typeof postData.json === 'string' ? postData.json : JSON.stringify(postData.json);

      // 获取timestamp
      const timestamp = urlParams.timestamp;

      console.log('📋 验证数据:');
      console.log('- timestamp:', timestamp);
      console.log('- json长度:', jsonString.length);
      console.log('- json前100字符:', jsonString.substring(0, 100));

      // 构建签名字符串：AppSecret + "json" + JSON字符串 + "timestamp" + timestamp值 + AppSecret
      const signString = APP_SECRET + 'json' + jsonString + 'timestamp' + timestamp + APP_SECRET;

      // MD5加密并转为小写
      const calculatedSign = crypto.createHash('md5').update(signString, 'utf8').digest('hex').toLowerCase();

      console.log('🔐 签名计算过程:');
      console.log('- AppSecret:', APP_SECRET);
      console.log('- 签名原文长度:', signString.length);
      console.log('- 签名原文前100字符:', signString.substring(0, 100));
      console.log('- 计算签名:', calculatedSign.toUpperCase());
      console.log('- 接收签名:', urlParams.sign.toUpperCase());

      const receivedSign = urlParams.sign.toLowerCase();
      const isValid = calculatedSign === receivedSign;

      if (isValid) {
        console.log('✅ 回调签名验证通过');
      } else {
        console.log('❌ 回调签名验证失败');

        // 尝试处理转义字符的情况（双反斜杠转单反斜杠）
        const normalizedJson = jsonString.replace(/\\\\/g, '\\');
        if (normalizedJson !== jsonString) {
          console.log('🔄 尝试转义字符处理...');
          const altSignString = APP_SECRET + 'json' + normalizedJson + 'timestamp' + timestamp + APP_SECRET;
          const altCalculatedSign = crypto.createHash('md5').update(altSignString, 'utf8').digest('hex').toLowerCase();

          console.log('- 转义处理后签名:', altCalculatedSign.toUpperCase());

          if (altCalculatedSign === receivedSign) {
            console.log('✅ 转义字符处理后签名验证通过');
            return true;
          }
        }
      }

      return isValid;
    } catch (error) {
      console.error('❌ 回调签名验证出错:', error);
      return false;
    }
  }

  /**
   * 生成API调用签名（用于调用Agiso发货接口）
   * 算法：md5(secret + 排序拼接的参数键值对 + secret)
   */
  private generateSignature(params: Record<string, string>): string {
    try {
      // 1. 对参数按ASCII码排序，排除sign参数
      const keys = Object.keys(params).filter(key => key !== 'sign').sort();

      // 2. 拼接参数：直接拼接键名+键值，无分隔符
      let paramString = '';
      for (const key of keys) {
        paramString += key + params[key];
      }

      // 3. 构建最终签名字符串：secret + 参数字符串 + secret
      const signString = APP_SECRET + paramString + APP_SECRET;

      // 4. MD5加密并转为小写
      const sign = crypto.createHash('md5').update(signString, 'utf8').digest('hex').toLowerCase();

      console.log('🔐 API签名生成:');
      console.log('- 参数:', keys.map(k => `${k}=${params[k]}`).join(', '));
      console.log('- 签名:', sign.toUpperCase());

      return sign;
    } catch (error) {
      console.error('生成API签名出错:', error);
      throw new Error('API签名生成失败');
    }
  }

  /**
   * 解析订单数据（处理大数字精度问题）
   */
  public parseOrderData(jsonString: string): OrderInfo {
    try {
      console.log('🔄 开始解析订单数据...');
      console.log('原始JSON长度:', jsonString.length);

      // 预处理JSON字符串，将可能的大数字字段转换为字符串避免精度丢失
      // 查找类似 "Tid": 4667065167300393304 的模式并转换为 "Tid": "4667065167300393304"
      let processedJson = jsonString
        .replace(/"(Tid|TidStr|Oid|OidStr)"\s*:\s*(\d{15,})/g, '"$1":"$2"')  // 15位以上数字转字符串
        .replace(/"(Tid|TidStr|Oid|OidStr)"\s*:\s*"(\d+)"/g, '"$1":"$2"');    // 确保已经是字符串的保持字符串

      console.log('📋 JSON预处理:');
      if (processedJson !== jsonString) {
        console.log('- 检测到大数字，已转换为字符串格式');
        console.log('- 原始:', jsonString.substring(0, 200));
        console.log('- 处理后:', processedJson.substring(0, 200));
      } else {
        console.log('- 未检测到需要处理的大数字');
      }

      const orderData = JSON.parse(processedJson);

      // 验证关键字段
      console.log('✅ 订单数据解析完成:');
      console.log('- Tid:', orderData.Tid, '(类型:', typeof orderData.Tid, ')');
      console.log('- TidStr:', orderData.TidStr, '(类型:', typeof orderData.TidStr, ')');
      if (orderData.Oid) {
        console.log('- Oid:', orderData.Oid, '(类型:', typeof orderData.Oid, ')');
        console.log('- OidStr:', orderData.OidStr, '(类型:', typeof orderData.OidStr, ')');
      }

      return orderData;
    } catch (error) {
      console.error('❌ 解析订单数据出错:', error);
      console.error('问题JSON:', jsonString);
      throw new Error('无效的订单数据格式');
    }
  }

  /**
   * 判断是否为下单回调
   */
  public isOrderCallback(aopic: string): boolean {
    return aopic === CALLBACK_TYPES.ORDER_CREATED;
  }

  /**
   * 判断是否为改备注回调
   */
  public isMemoCallback(aopic: string): boolean {
    return aopic === CALLBACK_TYPES.MEMO_UPDATED;
  }

  /**
   * 提取订单备注信息
   */
  public extractMemoInfo(sellerMemo: string): { uid: string; content: string } | null {
    try {
      // 解析格式：UID：654dfasadf88562adfefa\n内容：辉耀宝箱*100+帝国之坚*1
      const lines = sellerMemo.split('\n');
      let uid = '';
      let content = '';

      for (const line of lines) {
        if (line.startsWith('UID：') || line.startsWith('UID:')) {
          uid = line.replace(/^UID[：:]/, '').trim();
        } else if (line.startsWith('内容：') || line.startsWith('内容:')) {
          content = line.replace(/^内容[：:]/, '').trim();
        }
      }

      if (uid && content) {
        return { uid, content };
      }

      return null;
    } catch (error) {
      console.error('解析备注信息出错:', error);
      return null;
    }
  }

  /**
   * 调用Agiso自动发货接口
   */
  public async autoShip(orderInfo: OrderInfo, memoInfo: { uid: string; content: string }): Promise<boolean> {
    try {
      // 获取订单ID字符串，优先使用TidStr，否则使用Tid的字符串形式
      const tidString = orderInfo.TidStr ||
        (typeof orderInfo.Tid === 'string' ? orderInfo.Tid : orderInfo.Tid.toString());

      console.log('\n🚀 开始自动发货流程...');
      console.log('订单信息:', {
        tid: tidString,
        tidOriginal: orderInfo.Tid,
        tidStr: orderInfo.TidStr,
        buyerNick: orderInfo.BuyerNick,
        payment: orderInfo.Payment
      });
      console.log('备注信息:', memoInfo);

      // 构建API请求参数
      const timestamp = Math.floor(Date.now() / 1000).toString();

      const params: Record<string, string> = {
        tids: tidString,
        timestamp: timestamp,
        ignoreAldsLog: 'false',
        ignoreBlackList: 'false',
        ignoreOnOff: 'false',
        ignoreRefundCheck: 'false',
        ignoreRestricted: 'false',
        ignoreTradeStatusCheck: 'false'
      };

      // 生成签名
      const sign = this.generateSignature(params);
      params.sign = sign;

      console.log('📦 发货请求参数:', params);

      // 构建表单数据
      const formData = new URLSearchParams();
      Object.keys(params).forEach(key => {
        formData.append(key, params[key]!);
      });

      // 调用真实API
      const response = await fetch(AUTO_SHIP_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Bearer ${ACCESS_TOKEN}`,
          'ApiVersion': '1'
        },
        body: formData.toString()
      });

      const responseText = await response.text();
      console.log('📤 发货API响应:', responseText);

      if (response.ok) {
        const result = JSON.parse(responseText);
        if (result.IsSuccess) {
          console.log('✅ 发货成功！', result.Data?.ResultsInfo);
          return true;
        } else {
          console.error('❌ 发货失败:', result.Error_Msg);
          return false;
        }
      } else {
        console.error('❌ API调用失败:', response.status, responseText);
        return false;
      }
    } catch (error) {
      console.error('❌ 自动发货失败:', error);
      return false;
    }
  }

  /**
   * 处理订单完成逻辑
   */
  public async processCompleteOrder(orderInfo: OrderInfo, sellerMemo: string): Promise<boolean> {
    try {
      // 获取订单ID字符串，优先使用TidStr，否则使用Tid的字符串形式
      const tidString = orderInfo.TidStr ||
        (typeof orderInfo.Tid === 'string' ? orderInfo.Tid : orderInfo.Tid.toString());

      console.log('\n📋 订单完成处理开始...');
      console.log('订单ID:', tidString);
      console.log('原始Tid:', orderInfo.Tid);
      console.log('TidStr:', orderInfo.TidStr);

      // 提取备注信息
      const memoInfo = this.extractMemoInfo(sellerMemo);
      if (!memoInfo) {
        console.log('❌ 无法解析备注信息，跳过自动发货');
        return false;
      }

      console.log('✅ 备注解析成功:');
      console.log('  UID:', memoInfo.uid);
      console.log('  内容:', memoInfo.content);

      // 调用自动发货
      const shipResult = await this.autoShip(orderInfo, memoInfo);

      if (shipResult) {
        console.log('🎉 订单处理完成！');
        return true;
      } else {
        console.log('❌ 发货失败');
        return false;
      }
    } catch (error) {
      console.error('处理完成订单时出错:', error);
      return false;
    }
  }
} 