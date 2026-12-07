"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdmin } from "@/lib/admin/auth";
import { cancelOrder } from "@/lib/orders/cancel-order";

const allowedTransitions: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Packed", "Cancelled"],
  Packed: ["Shipped"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

export async function updateOrderStatus(
  orderId: number,
  newStatus: string
) {
  await requireAdmin();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Invalid order ID.");
  }

  if (newStatus === "Cancelled") {
    await cancelOrder(
      orderId,
      "Ramani order cancelled by admin."
    );

    revalidateOrderPaths(orderId);
    return;
  }

  const { data: order, error: fetchError } =
    await supabaseAdmin
      .from("orders")
      .select("id, order_status")
      .eq("id", orderId)
      .maybeSingle();

  if (fetchError) {
    console.error("ADMIN ORDER FETCH ERROR:", fetchError);
    throw new Error("Unable to fetch order. Please try again.");
  }

  if (!order) {
    console.error("ADMIN ORDER NOT FOUND:", orderId);
    throw new Error(`Order not found for ID ${orderId}.`);
  }

  const currentStatus = order.order_status;

  if (currentStatus === newStatus) {
    return;
  }

  const allowedNextStatuses =
    allowedTransitions[currentStatus];

  if (!allowedNextStatuses?.includes(newStatus)) {
    throw new Error(
      `Cannot change order status from ${currentStatus} to ${newStatus}.`
    );
  }

  const { data: updatedOrder, error: updateError } =
    await supabaseAdmin
      .from("orders")
      .update({
        order_status: newStatus,
      })
      .eq("id", orderId)
      .eq("order_status", currentStatus)
      .select("id")
      .maybeSingle();

  if (updateError) {
    console.error("ADMIN ORDER UPDATE ERROR:", updateError);
    throw new Error("Unable to update order status.");
  }

  if (!updatedOrder) {
    throw new Error(
      "Order status changed elsewhere. Refresh the page and try again."
    );
  }

  revalidateOrderPaths(orderId);
}

function revalidateOrderPaths(orderId: number) {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
}
