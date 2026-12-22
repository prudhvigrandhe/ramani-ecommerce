import { supabaseAdmin } from "@/lib/supabase-admin";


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
    cancellations: cancellations ?? [],
  };
}
