export type Availability = "available" | "limited" | "unavailable";
export type CleaningOption = "whole" | "cleaned" | "sliced" | "custom";

export interface Category {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  path: string;
  url: string;
  alt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  tamilName?: string;
  categoryId: string;
  categorySlug: string;
  pricePerKg: number;
  stockKg: number;
  lowStockKg: number;
  isAvailable: boolean;
  isActive: boolean;
  /** Derived for customers from availability flag and stock. */
  availability: Availability;
  description: string;
  cleaningOptions: CleaningOption[];
  images: ProductImage[];
  isDemo: boolean;
}

export interface CartItem {
  productId: string;
  cleaning: CleaningOption;
  qtyKg: number;
}
