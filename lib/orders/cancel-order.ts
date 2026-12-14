
import { supabaseAdmin } from "@/lib/supabase-admin";
import { razorpay } from "@/lib/razorpay";
import {
  getOrCreateRefundOperation,
  getRefundOperation,
} from "@/lib/orders/refund-operation";
import { processRefundOperation } from "@/lib/orders/process-refund-operation";

export async function cancelOrder(
  orderId: number,
  refundReason = "Ramani order cancelled by customer."
) {
  // Prepare cancellation and restore inventory atomically.
  const { data: cancellation, error: cancellationError } =
    await supabaseAdmin.rpc("prepare_order_cancellation", {
      p_order_id: orderId,
    });

  if (cancellationError) {
    console.error("ORDER CANCELLATION PREPARATION ERROR:", cancellationError);

    const message = cancellationError.message ?? "";

    if (message.includes("ORDER_NOT_CANCELLABLE:")) {
      throw new Error(
        `Cannot cancel an order with status ${
          message.split("ORDER_NOT_CANCELLABLE:")[1]
        }.`
      );
    }

    if (message.includes("ORDER_NOT_FOUND")) {
      throw new Error("Order not found.");
    }

    throw new Error("Unable to prepare order cancellation.");
  }

  if (cancellation?.already_refunded) {
    return {
      cancelled: true,
      refunded: true,
      alreadyRefunded: true,
    };
  }

  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("id, payment_status, total, razorpay_payment_id")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    throw new Error(
      "Order was cancelled, but payment details could not be loaded."
    );
  }

  if (order.payment_status !== "Refund Pending") {
    return {
      cancelled: true,
      refunded: false,
      alreadyRefunded: false,
    };
  }

  const paymentId = order.razorpay_payment_id;

  if (!paymentId) {
    throw new Error(
      "Order was cancelled, but the payment ID is missing. Please contact support."
    );
  }

  const sourceId = String(orderId);

  // Always retrieve an existing operation before calculating a new refund.
  let operation = await getRefundOperation(
    "order_cancellation",
    sourceId
  );

  if (!operation) {
    const payment = await razorpay.payments.fetch(paymentId);

    const originalAmount = Math.round(Number(order.total) * 100);
    const amountRefunded = Number(payment.amount_refunded ?? 0);
    const remainingAmount = originalAmount - amountRefunded;

    if (remainingAmount <= 0) {
      await markPaymentRefunded(orderId);

      return {
        cancelled: true,
        refunded: true,
        alreadyRefunded: true,
      };
    }

    operation = await getOrCreateRefundOperation({
      sourceType: "order_cancellation",
      sourceId,
      paymentId,
      amount: remainingAmount,
      reason: refundReason,
    });
  }

  // Do not automatically resubmit pending or uncertain operations.
  if (operation.status === "processed") {
    await markPaymentRefunded(orderId);

    return {
      cancelled: true,
      refunded: true,
      alreadyRefunded: true,
    };
  }

  if (
    operation.status === "pending"
  ) {
    return {
      cancelled: true,
      refunded: false,
      refundPending: true,
    };
  }

  if (operation.status === "failed") {
    throw new Error(
      "Order was cancelled, but the refund failed. Please contact support."
    );
  }

  const result = await processRefundOperation(operation);

  if (result.status === "processed") {
    await markPaymentRefunded(orderId);

    return {
      cancelled: true,
      refunded: true,
      alreadyRefunded: false,
    };
  }

  return {
    cancelled: true,
    refunded: false,
    refundPending: true,
  };
}

async function markPaymentRefunded(orderId: number) {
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

  if (error || !data) {
    console.error("ORDER REFUNDED STATUS UPDATE ERROR:", error);

    throw new Error(
      "Payment may have been refunded, but the order payment status could not be updated."
    );
  }
}
