import { supabaseAdmin } from "@/lib/supabase-admin";

export async function enqueueOrderCancelledEmail(orderId: number) {
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("id, email")
    .eq("id", orderId)
    .single();

  if (orderError || !order?.email) {
    throw new Error("Could not load customer email for cancellation notification.");
  }

  const { error } = await supabaseAdmin
    .from("notification_outbox")
    .upsert(
      {
        order_id: orderId,
        notification_type: "order_cancelled",
        recipient_email: order.email,
        status: "pending",
        idempotency_key: `order-cancelled-${orderId}`,
      },
      {
        onConflict: "idempotency_key",
        ignoreDuplicates: true,
      }
    );

  if (error) {
    throw error;
  }
}