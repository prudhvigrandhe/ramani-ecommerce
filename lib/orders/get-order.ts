
import { supabaseAdmin } from "@/lib/supabase-admin";

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  price: number;
  quantity: number;
  size: string;
  subtotal: number;
  cancelled_quantity: number | null;
}

export interface OrderItemCancellation {
  id: string;
  order_item_id: number;
  quantity: number;
  refund_amount: number;
  status: string;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export async function getOrder(id: number) {
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select(`
      *,
      order_items (*)
    `)
    .eq("id", id)
    .single();

  if (error) {
    console.error("GET ORDER ERROR:", error);
    return null;
  }

  const { data: cancellations, error: cancellationsError } =
    await supabaseAdmin
      .from("order_item_cancellations")
      .select(`
        id,
        order_item_id,
        quantity,
        refund_amount,
        status,
        reason,
        created_at,
        updated_at
      `)
      .eq("order_id", id)
      .order("created_at", { ascending: true });

  if (cancellationsError) {
    console.error(
      "GET ORDER CANCELLATIONS ERROR:",
      cancellationsError
    );
    return null;
  }

  return {
    ...data,
    order_items: (data.order_items ?? []) as OrderItem[],
    cancellations: (cancellations ?? []) as OrderItemCancellation[],
  };
}
