import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartItem, CleaningOption } from "../types";
import { useCatalog } from "./CatalogContext";

const STORAGE_KEY = "messia-cart-v1";
const STEP = 0.5;
const MIN = 0.5;
const MAX = 20;

export interface CartLine extends CartItem {
  slug: string;
  cleaningOptions: CleaningOption[];
  name: string;
  pricePerKg: number;
  lineTotal: number;
  unavailable: boolean;
}

interface CartApi {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (productId: string, qtyKg: number, cleaning: CleaningOption) => void;
  setQty: (productId: string, cleaning: CleaningOption, qtyKg: number) => void;
  setCleaning: (productId: string, from: CleaningOption, to: CleaningOption) => void;
  remove: (productId: string, cleaning: CleaningOption) => void;
}

const CartContext = createContext<CartApi | null>(null);

const clamp = (q: number) => Math.min(MAX, Math.max(MIN, Math.round(q / STEP) * STEP));

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useCatalog();
  const [items, setItems] = useState<CartItem[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: cart still works for this session */
    }
  }, [items]);

  const add = useCallback<CartApi["add"]>((productId, qtyKg, cleaning) => {
    setItems((prev) => {
      const hit = prev.find((i) => i.productId === productId && i.cleaning === cleaning);
      if (hit) return prev.map((i) => (i === hit ? { ...i, qtyKg: clamp(i.qtyKg + qtyKg) } : i));
      return [...prev, { productId, cleaning, qtyKg: clamp(qtyKg) }];
    });
  }, []);

  const setQty = useCallback<CartApi["setQty"]>((productId, cleaning, qtyKg) => {
    setItems((prev) =>
      prev.map((i) => (i.productId === productId && i.cleaning === cleaning ? { ...i, qtyKg: clamp(qtyKg) } : i)),
    );
  }, []);

  const setCleaning = useCallback<CartApi["setCleaning"]>((productId, from, to) => {
    setItems((prev) => {
      const moving = prev.find((i) => i.productId === productId && i.cleaning === from);
      if (!moving || from === to) return prev;
      const rest = prev.filter((i) => i !== moving);
      const twin = rest.find((i) => i.productId === productId && i.cleaning === to);
      if (twin) return rest.map((i) => (i === twin ? { ...i, qtyKg: clamp(i.qtyKg + moving.qtyKg) } : i));
      return prev.map((i) => (i === moving ? { ...i, cleaning: to } : i));
    });
  }, []);

  const remove = useCallback<CartApi["remove"]>((productId, cleaning) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.cleaning === cleaning)));
  }, []);

  const value = useMemo<CartApi>(() => {
    const lines: CartLine[] = items.flatMap((i) => {
      const p = products.find((x) => x.id === i.productId);
      if (!p) return [];
      return [{ ...i, slug: p.slug, cleaningOptions: p.cleaningOptions, name: p.name, pricePerKg: p.pricePerKg, lineTotal: p.pricePerKg * i.qtyKg, unavailable: p.availability === "unavailable" }];
    });
    return {
      lines,
      count: lines.length,
      subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
      add,
      setQty,
      setCleaning,
      remove,
    };
  }, [items, products, add, setQty, setCleaning, remove]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export const QTY_STEP = STEP;
export const QTY_MIN = MIN;
export const QTY_MAX = MAX;
