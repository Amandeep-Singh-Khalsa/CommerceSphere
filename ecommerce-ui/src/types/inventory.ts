export interface StockResponse {
  productId: number;
  quantity: number;
  inStock: boolean;
}

export interface UpdateStockRequest {
  quantity: number;
}
