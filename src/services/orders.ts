import { supabase } from "../integrations/supabase";
import type { CleaningOption } from "../types";

export interface OrderItemInput {
  slug: string;
  qty_kg: number;
  cleaning: CleaningOption;
}

export interface PlaceOrderInput {
  customer_name: string;
  mobile: string;
  alt_mobile?: string;
  address: string;
  area_id: string;
  landmark?: string;
  instructions?: string;
  payment_method: "cod" | "upi";
  upi_reference?: string;
  latitude?: number;
  longitude?: number;
  location_accuracy_m?: number;
  items: OrderItemInput[];
}

export interface PlacedOrder {
  order_number: string;
  subtotal: number;
  delivery_charge: number;
  total: number;
  payment_method: "cod" | "upi";
  upi_id: string | null;
  whatsapp_number: string | null;
}

export interface DeliveryArea {
  id: string;
  name: string;
  delivery_charge: number;
  min_order: number;
  delivery_window: string;
}

export interface TrackedOrder {
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total: number;
  created_at: string;
}

export async function fetchDeliveryAreas(): Promise<DeliveryArea[]> {
  const { data, error } = await supabase
    .from("delivery_areas")
    .select("id, name, delivery_charge, min_order, delivery_window")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  const rows = (data ?? []) as Array<{ id: string; name: string; delivery_charge: number | string; min_order: number | string; delivery_window: string }>;
  return rows.map((a) => ({
    id: a.id,
    name: a.name,
    delivery_charge: Number(a.delivery_charge),
    min_order: Number(a.min_order),
    delivery_window: a.delivery_window,
  }));
}

export async function fetchUpiId(): Promise<string | null> {
  const { data, error } = await supabase.from("shop_config").select("value").eq("key", "upi_id").maybeSingle();
  if (error) throw error;
  return (data?.value as string | undefined) ?? null;
}

export async function fetchWhatsappNumber(): Promise<string | null> {
  const { data, error } = await supabase
    .from("shop_config")
    .select("value")
    .eq("key", "whatsapp_number")
    .maybeSingle();
  if (error) throw error;
  const number = (data?.value as string | undefined)?.replace(/\D/g, "");
  return number || null;
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
  const { data, error } = await supabase.rpc("create_order", { p: input });
  if (error) throw error;
  return data as PlacedOrder;
}

export async function trackOrder(orderNumber: string, mobile: string): Promise<TrackedOrder | null> {
  const { data, error } = await supabase.rpc("track_order", { p_order_number: orderNumber, p_mobile: mobile });
  if (error) throw error;
  return (data as TrackedOrder | null) ?? null;
}
