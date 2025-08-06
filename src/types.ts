export interface RequestInfo {
  method: string;
  url: string;
  queryParams: Record<string, any>;
  headers: Record<string, string>;
  userAgent?: string;
  ipAddress?: string;
  host?: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResult {
  data: any[];
  pagination: PaginationInfo;
}

export interface OrderCallback {
  json: string;
  sign: string;
  aopic: string;
  timestamp: string;
  fromPlatform: string;
}

export interface OrderInfo {
  Tid: number | string;  // 支持字符串类型避免大数字精度问题
  TidStr?: string;
  Oid?: number | string;  // 支持字符串类型避免大数字精度问题
  OidStr?: string;
  SellerOpenUid: string;
  Status?: string;
  SellerNick: string;
  BuyerNick: string;
  BuyerOpenUid: string;
  Payment?: string;
  Type?: string;
  SellerFlag?: number;
  SellerMemo?: string;
}

export interface OrderRecord {
  id?: number;
  tid: string;
  order_data: string;
  memo_data?: string;
  order_received: boolean;
  memo_received: boolean;
  shipped: boolean;
  seller_memo?: string;
  buyer_nick?: string;
  seller_nick?: string;
  payment?: string;
  created_at?: Date;
  updated_at?: Date;
} 