
"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdmin } from "@/lib/admin/auth";
import { cancelOrder } from "@/lib/orders/cancel-order";
import {
  getRefundOperation,
} from "@/lib/orders/refund-operation";
import {
  processRefundOperation,
} from "@/lib/orders/process-refund-operation";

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

/**
 * Admin-only retry for an existing cancelled order refund.
 * Does not create a new refund operation or restore inventory.
 */
export async function retryOrderRefund(orderId: number) {
  await requireAdmin();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Invalid order ID.");
  }

  const { data: order, error: orderError } =
    await supabaseAdmin
      .from("orders")
      .select("id, order_status, payment_status")
      .eq("id", orderId)
      .maybeSingle();

  if (orderError || !order) {
    console.error("REFUND RETRY ORDER LOOKUP ERROR:", orderError);
    throw new Error("Unable to find the order.");
  }

  if (order.order_status !== "Cancelled") {
    throw new Error(
      "Refund retry is only allowed for cancelled orders."
    );
  }

  if (order.payment_status === "Refunded") {
    return { status: "processed" as const };
  }

  if (order.payment_status !== "Refund Pending") {
    throw new Error(
      "This order does not have a pending refund."
    );
  }

  const operation = await getRefundOperation(
    "order_cancellation",
    String(orderId)
  );

  if (!operation) {
    throw new Error(
      "No existing refund operation was found. Manual review is required."
    );
  }

  if (operation.status === "processed") {
    await markOrderRefunded(orderId);
    revalidateOrderPaths(orderId);

    return { status: "processed" as const };
  }

  if (operation.status === "pending") {
    return { status: "pending" as const };
  }

  if (operation.status === "processing") {
    return { status: "processing" as const };
  }

  if (operation.status === "failed") {
    throw new Error(
      "This refund has failed. Manual review is required before another attempt."
    );
  }

  if (
    operation.status !== "created" &&
    operation.status !== "unknown"
  ) {
    throw new Error(
      `Refund operation has unexpected status: ${operation.status}.`
    );
  }

  // Reuse the existing operation and its original idempotency key.
  const result = await processRefundOperation(operation);

  if (result.status === "processed") {
    await markOrderRefunded(orderId);
  }

  revalidateOrderPaths(orderId);

  return {
    status: result.status,
  };
}

async function markOrderRefunded(orderId: number) {
  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({
      payment_status: "Refunded",
      refund_status: "refunded",
      refund_error: null,
      refund_processing_token: null,
      refund_processing_until: null,
    })
    .eq("id", orderId)
    .eq("order_status", "Cancelled")
    .eq("payment_status", "Refund Pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("ORDER REFUNDED STATUS UPDATE ERROR:", error);
    throw new Error(
      "Refund may have succeeded, but the order status could not be updated."
    );
  }

  if (!data) {
    const { data: currentOrder } = await supabaseAdmin
      .from("orders")
      .select("payment_status")
      .eq("id", orderId)
      .maybeSingle();

    if (currentOrder?.payment_status !== "Refunded") {
      throw new Error(
        "Unable to confirm the refunded order status."
      );
    }
  }
}

function revalidateOrderPaths(orderId: number) {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
}
