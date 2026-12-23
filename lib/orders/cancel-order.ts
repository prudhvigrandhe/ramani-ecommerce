
import { supabaseAdmin } from "@/lib/supabase-admin";
import { razorpay } from "@/lib/razorpay";

import {
  getOrCreateRefundOperation,
  getRefundOperation,
} from "@/lib/orders/refund-operation";

import { processRefundOperation } from "@/lib/orders/process-refund-operation";

import { enqueueOrderCancelledEmail } from "@/lib/notifications/enqueue-order-cancelled";
import { processNotificationOutbox } from "@/lib/notifications/process-notification-outbox";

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
    console.error(
      "ORDER CANCELLATION PREPARATION ERROR:",
      cancellationError
    );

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

  // Queue and immediately process the cancellation email.
  // The daily cron will retry failed notifications.
  try {
    await enqueueOrderCancelledEmail(orderId);
    await processNotificationOutbox();
  } catch (error) {
    console.error(
      "ORDER CANCELLATION EMAIL PROCESSING ERROR:",
      error
    );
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

  // Retrieve an existing full-order refund operation first.
  let operation = await getRefundOperation(
    "order_cancellation",
    sourceId
  );

  if (!operation) {
    const payment = await razorpay.payments.fetch(paymentId);

    const originalAmount = Math.round(
      Number(order.total) * 100
    );

    const amountAlreadyRefunded = Number(
      payment.amount_refunded ?? 0
    );

    /*
     * Find partial item refund operations that are still
     * in progress. These amounts must be reserved because
     * Razorpay may not yet include them in amount_refunded.
     */
    const { data: itemCancellations, error: itemError } =
      await supabaseAdmin
        .from("order_item_cancellations")
        .select("refund_operation_id")
        .eq("order_id", orderId)
        .not("refund_operation_id", "is", null);

    if (itemError) {
      console.error(
        "ITEM CANCELLATION REFUND LOOKUP ERROR:",
        itemError
      );

      throw new Error(
        "Unable to verify existing item refunds. Full-order refund was not started."
      );
    }

    const operationIds = [
      ...new Set(
        (itemCancellations ?? [])
          .map((item) => item.refund_operation_id)
          .filter(
            (id): id is string => typeof id === "string"
          )
      ),
    ];

    let pendingItemRefundAmount = 0;

    if (operationIds.length > 0) {
      const {
        data: itemRefundOperations,
        error: operationError,
      } = await supabaseAdmin
        .from("refund_operations")
        .select("id, amount, status")
        .in("id", operationIds)
        .in("status", [
          "created",
          "processing",
          "pending",
          "unknown",
        ]);

      if (operationError) {
        console.error(
          "PENDING ITEM REFUND OPERATIONS LOOKUP ERROR:",
          operationError
        );

        throw new Error(
          "Unable to verify pending item refunds. Full-order refund was not started."
        );
      }

      pendingItemRefundAmount = (
        itemRefundOperations ?? []
      ).reduce(
        (total, refund) => total + Number(refund.amount),
        0
      );
    }

    /*
     * Razorpay's amount_refunded includes completed refunds.
     * Add outstanding item refund operations to reserve their
     * amounts and prevent a duplicate full-order refund.
     */
    const totalRefundAmountReserved =
      amountAlreadyRefunded + pendingItemRefundAmount;

    const remainingAmount =
      originalAmount - totalRefundAmountReserved;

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
    operation.status === "pending" ||
    operation.status === "processing" ||
    operation.status === "unknown"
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

  if (error) {
    console.error(
      "ORDER REFUNDED STATUS UPDATE ERROR:",
      error
    );

    throw new Error(
      "Payment may have been refunded, but the order payment status could not be updated."
    );
  }

  // Update succeeded.
  if (data) {
    return;
  }

  // Another process, such as the Razorpay webhook,
  // may already have updated the order.
  const { data: latestOrder, error: fetchError } =
    await supabaseAdmin
      .from("orders")
      .select("order_status, payment_status")
      .eq("id", orderId)
      .maybeSingle();

  if (fetchError || !latestOrder) {
    console.error(
      "ORDER REFUNDED STATUS VERIFICATION ERROR:",
      fetchError
    );

    throw new Error(
      "Could not verify the final refund status."
    );
  }

  // Already updated by another process.
  if (
    latestOrder.order_status === "Cancelled" &&
    latestOrder.payment_status === "Refunded"
  ) {
    return;
  }

  throw new Error(
    "Payment may have been refunded, but the order payment status could not be updated."
  );
}
