export interface Product {
  id: number;
  name: string;
  description: string | null;
  category: string;
  brand: string;
  price: number;
  availableStock: number;
  inStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequest {
  name: string;
  description?: string | null;
  category: string;
  brand: string;
  price: number;
  initialStock: number;
}

export interface ProductListParams {
  category?: string;
  brand?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ProductSearchResult {
  id: number;
  name: string;
  description: string | null;
  category: string;
  brand: string;
  price: number;
}

export interface SearchParams {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
}
