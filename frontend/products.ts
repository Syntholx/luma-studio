export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  description: string;
  slug: string;
  variants: ProductVariant[];
  imageUrl: string;
  imageAlt: string;
};

export type ProductVariant = {
  id: number;
  size: string;
  price: number;
  isAvailable: boolean;
};
