export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string;
  brand: string | null;
}

export interface ProductRequest {
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
}
