import { supabase } from "../integrations/supabase";
import type { CleaningOption, ProductImage } from "../types";
import { compressImage } from "../utils/image";
import { slugify } from "../utils/errors";

export interface ProductInput {
  name: string;
  tamilName: string;
  categoryId: string;
  pricePerKg: number;
  lowStockKg: number;
  isAvailable: boolean;
  isActive: boolean;
  description: string;
  cleaningOptions: CleaningOption[];
}

export async function saveProduct(id: string | null, input: ProductInput): Promise<string> {
  const row = {
    name: input.name.trim(),
    tamil_name: input.tamilName.trim() || null,
    category_id: input.categoryId,
    price_per_kg: input.pricePerKg,
    low_stock_kg: input.lowStockKg,
    is_available: input.isAvailable,
    is_active: input.isActive,
    description: input.description.trim(),
    cleaning_options: input.cleaningOptions,
    is_demo: false,
  };
  if (id) {
    const { error } = await supabase.from("products").update(row).eq("id", id);
    if (error) throw error;
    return id;
  }
  const slug = slugify(input.name) || `item-${Date.now()}`;
  const { data, error } = await supabase.from("products").insert({ ...row, slug }).select("id").single();
  if (error) throw error;
  return (data as { id: string }).id;
}

export async function setProductFlags(id: string, flags: { is_available?: boolean; is_active?: boolean }) {
  const { error } = await supabase.from("products").update(flags).eq("id", id);
  if (error) throw error;
}

export async function adjustStock(productId: string, newStock: number, reason: string) {
  const { error } = await supabase.rpc("admin_adjust_stock", {
    p_product: productId,
    p_new_stock: newStock,
    p_reason: reason,
  });
  if (error) throw error;
}

export async function uploadProductImages(productId: string, files: File[], startOrder: number, alt: string) {
  for (let i = 0; i < files.length; i++) {
    const blob = await compressImage(files[i]);
    const path = `${productId}/${crypto.randomUUID()}.webp`;
    const up = await supabase.storage.from("product-images").upload(path, blob, { contentType: "image/webp" });
    if (up.error) throw up.error;
    const ins = await supabase.from("product_images").insert({ product_id: productId, path, alt, sort_order: startOrder + i });
    if (ins.error) throw ins.error;
  }
}

export async function deleteProductImage(img: ProductImage) {
  const { error } = await supabase.from("product_images").delete().eq("id", img.id);
  if (error) throw error;
  await supabase.storage.from("product-images").remove([img.path]);
}

export async function saveCategory(id: string | null, v: { name: string; sortOrder: number; isActive: boolean }) {
  const row = { name: v.name.trim(), sort_order: v.sortOrder, is_active: v.isActive };
  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", id)
    : await supabase.from("categories").insert({ ...row, slug: slugify(v.name) });
  if (error) throw error;
}

export interface AdminOrderItem {
  id: string;
  product_name: string;
  unit_price: number;
  qty_kg: number;
  cleaning: string;
  line_total: number;
}

export interface AdminPayment {
  id: string;
  method: "cod" | "upi";
  amount: number;
  upi_reference: string | null;
  status: "pending_verification" | "verified" | "rejected";
}

export interface AdminOrder {
  id: string;
  order_number: string;
  customer_name: string;
  mobile: string;
  alt_mobile: string | null;
  address: string;
  area_name: string | null;
  landmark: string | null;
  instructions: string | null;
  subtotal: number;
  delivery_charge: number;
  total: number;
  payment_method: "cod" | "upi";
  payment_status: "unpaid" | "pending_verification" | "paid" | "failed";
  status: "pending" | "confirmed" | "preparing" | "ready_for_dispatch" | "out_for_delivery" | "delivered" | "cancelled";
  admin_notes: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_m: number | null;
  created_at: string;
  order_items: AdminOrderItem[];
  payments: AdminPayment[];
}

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*), payments(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AdminOrder[];
}

export async function updateAdminOrder(
  orderId: string,
  status: AdminOrder["status"],
  paymentStatus: AdminOrder["payment_status"],
  adminNotes: string,
) {
  const { error } = await supabase.rpc("admin_update_order", {
    p_order_id: orderId,
    p_status: status,
    p_payment_status: paymentStatus,
    p_admin_notes: adminNotes.trim() || null,
  });
  if (error) throw error;
}

export async function updateAdminPayment(
  orderId: string,
  status: "pending_verification" | "verified" | "rejected",
) {
  const { error } = await supabase.rpc("admin_update_payment", {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw error;
}

export async function cancelAdminOrder(orderId: string) {
  const { error } = await supabase.rpc("admin_cancel_order", { p_order_id: orderId });
  if (error) throw error;
}

export interface DeliveryAreaAdmin {
  id: string;
  name: string;
  delivery_charge: number;
  min_order: number;
  delivery_window: string;
  is_active: boolean;
}

export interface ShopSettings {
  upi_id: string;
  whatsapp_number: string;
  business_phone: string;
  free_delivery_above: number;
  store_open: boolean;
  business_hours: string;
  default_delivery_charge: number;
  min_order_amount: number;
}

export async function fetchAdminSettings(): Promise<{ areas: DeliveryAreaAdmin[]; settings: ShopSettings }> {
  const [areaResult, configResult, storeResult] = await Promise.all([
    supabase
      .from("delivery_areas")
      .select("id, name, delivery_charge, min_order, delivery_window, is_active")
      .order("name"),
    supabase
      .from("shop_config")
      .select("key, value"),
    supabase
      .from("store_settings")
      .select("business_name, whatsapp_number, phone, upi_id, default_delivery_charge, min_order_amount, free_delivery_threshold, business_hours, store_open")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (areaResult.error) throw areaResult.error;
  if (configResult.error) throw configResult.error;
  if (storeResult.error) throw storeResult.error;

  const config = Object.fromEntries(
    ((configResult.data ?? []) as Array<{ key: string; value: string }>).map((row) => [row.key, row.value]),
  );
  const store = storeResult.data as {
    whatsapp_number: string | null;
    phone: string | null;
    upi_id: string | null;
    default_delivery_charge: number | null;
    min_order_amount: number | null;
    free_delivery_threshold: number | null;
    business_hours: string | null;
    store_open: boolean;
  } | null;

  return {
    areas: ((areaResult.data ?? []) as Array<Omit<DeliveryAreaAdmin, "delivery_charge" | "min_order"> & {
      delivery_charge: number | string;
      min_order: number | string;
    }>).map((area) => ({
      ...area,
      delivery_charge: Number(area.delivery_charge),
      min_order: Number(area.min_order),
      delivery_window: area.delivery_window ?? "",
    })),
    settings: {
      upi_id: config.upi_id ?? store?.upi_id ?? "",
      whatsapp_number: config.whatsapp_number ?? store?.whatsapp_number ?? "",
      business_phone: store?.phone ?? "",
      free_delivery_above: Number(config.free_delivery_above ?? store?.free_delivery_threshold ?? 999),
      store_open: store?.store_open ?? true,
      business_hours: store?.business_hours ?? "",
      default_delivery_charge: Number(store?.default_delivery_charge ?? 10),
      min_order_amount: Number(store?.min_order_amount ?? 150),
    },
  };
}

export async function saveShopSettings(settings: ShopSettings) {
  const values = [
    { key: "upi_id", value: settings.upi_id.trim() },
    { key: "whatsapp_number", value: settings.whatsapp_number.trim() },
    { key: "free_delivery_above", value: String(settings.free_delivery_above) },
  ];

  for (const row of values) {
    const { error } = await supabase.from("shop_config").upsert(row, { onConflict: "key" });
    if (error) throw error;
  }

  const { error } = await supabase.from("store_settings").upsert({
    id: 1,
    business_name: "Messia Sea Food",
    whatsapp_number: settings.whatsapp_number.trim() || null,
    phone: settings.business_phone.trim() || null,
    upi_id: settings.upi_id.trim() || null,
    default_delivery_charge: settings.default_delivery_charge,
    min_order_amount: settings.min_order_amount,
    free_delivery_threshold: settings.free_delivery_above,
    business_hours: settings.business_hours.trim() || null,
    store_open: settings.store_open,
  });
  if (error) throw error;
}

export async function saveDeliveryArea(area: {
  id?: string;
  name: string;
  delivery_charge: number;
  min_order: number;
  delivery_window: string;
  is_active: boolean;
}) {
  const row = {
    name: area.name.trim(),
    delivery_charge: area.delivery_charge,
    min_order: area.min_order,
    delivery_window: area.delivery_window.trim(),
    is_active: area.is_active,
  };
  const { error } = area.id
    ? await supabase.from("delivery_areas").update(row).eq("id", area.id)
    : await supabase.from("delivery_areas").insert(row);
  if (error) throw error;
}
