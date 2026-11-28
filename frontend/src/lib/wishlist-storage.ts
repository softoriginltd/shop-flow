export type WishlistProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  salePrice: number | null;
  stockStatus: string;
  thumbnail: string | null;
  freeDelivery?: boolean;
};

export type WishlistItem = {
  id: string;
  productId: string;
  createdAt: string;
  product: WishlistProduct;
};

const STORAGE_KEY = "shop-flow:wishlist";
const QUANTITY_STORAGE_KEY = "shop-flow:wishlist-quantities";

export const getGuestWishlist = (): WishlistItem[] => {
  if (typeof window === "undefined") return [];

  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value)
      ? value.filter((item): item is WishlistItem => Boolean(item?.id && item?.productId && item?.product?.slug))
      : [];
  } catch {
    return [];
  }
};

const saveGuestWishlist = (items: WishlistItem[]) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Keep wishlist controls usable if browser storage is unavailable.
  }
};

export const addGuestWishlistItem = (
  product: WishlistProduct,
): WishlistItem[] => {
  const items = getGuestWishlist();
  if (items.some((item) => item.productId === product.id)) return items;

  const next = [
    {
      id: `guest:${product.id}`,
      productId: product.id,
      createdAt: new Date().toISOString(),
      product,
    },
    ...items,
  ];
  saveGuestWishlist(next);
  return next;
};

export const removeGuestWishlistItem = (id: string): WishlistItem[] => {
  const next = getGuestWishlist().filter((item) => item.id !== id);
  saveGuestWishlist(next);
  return next;
};

export const clearGuestWishlist = () => saveGuestWishlist([]);

export const getWishlistQuantities = (): Record<string, number> => {
  if (typeof window === "undefined") return {};
  try {
    const value = JSON.parse(window.localStorage.getItem(QUANTITY_STORAGE_KEY) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).map(([productId, quantity]) => [
        productId,
        Math.max(1, Math.min(99, Number(quantity) || 1)),
      ]),
    );
  } catch {
    return {};
  }
};

export const setWishlistQuantity = (productId: string, quantity: number) => {
  if (typeof window === "undefined") return;
  try {
    const quantities = getWishlistQuantities();
    quantities[productId] = Math.max(1, Math.min(99, Math.floor(quantity) || 1));
    window.localStorage.setItem(QUANTITY_STORAGE_KEY, JSON.stringify(quantities));
  } catch {
    // Quantity controls still work for the current page if browser storage is unavailable.
  }
};

export const removeWishlistQuantity = (productId: string) => {
  if (typeof window === "undefined") return;
  try {
    const quantities = getWishlistQuantities();
    delete quantities[productId];
    window.localStorage.setItem(QUANTITY_STORAGE_KEY, JSON.stringify(quantities));
  } catch {
    // Ignore unavailable browser storage.
  }
};
