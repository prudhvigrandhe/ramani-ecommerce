import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

import { razorpay } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getOrCreateRefundOperation,
  getRefundOperation,
} from "@/lib/orders/refund-operation";
import { processRefundOperation } from "@/lib/orders/process-refund-operation";
import { sendOrderConfirmationEmail } from "@/lib/send-order-confirmation-email";

type StockRefundResult =
  | "processed"
  | "already_refunded"
  | "processing"
  | "pending"
  | "unknown"
  | "failed";

  interface WebhookEntity {
    id?: unknown;
    order_id?: unknown;
    payment_id?: unknown;
    amount?: unknown;
    status?: unknown;
    notes?: Record<string, unknown>;
    error_description?: unknown;
    error_reason?: unknown;
  }

  interface RazorpayWebhookPayload {
    event?: unknown;
    payload?: {
      payment?: {
        entity?: WebhookEntity;
      };
      order?: {
        entity?: WebhookEntity;
      };
      refund?: {
        entity?: WebhookEntity;
      };
    };
  }
  
  interface RefundOperationRecord {
    id: string;
    source_type: string;
    source_id: string;
    razorpay_payment_id: string;
    razorpay_refund_id: string | null;
    amount: number;
    status: string;
  }

function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest();

  const supplied = Buffer.from(signature, "hex");

  return (
    expected.length === supplied.length &&
    crypto.timingSafeEqual(expected, supplied)
  );
}

/**
 * Reuses the existing stock-unavailable refund operation.
 * Never creates a second operation for the same Razorpay order.
 */
async function processPendingPaymentRefund(
  orderId: string,
  paymentId: string,
  originalAmount: number
): Promise<StockRefundResult> {
  try {
    let operation = await getRefundOperation(
      "stock_unavailable",
      orderId
    );

    if (!operation) {
      const payment = await razorpay.payments.fetch(paymentId);

      if (
        payment.order_id !== orderId ||
        payment.status !== "captured"
      ) {
        console.error("STOCK REFUND PAYMENT VALIDATION FAILED", {
          orderId,
          paymentId,
          paymentOrderId: payment.order_id,
          paymentStatus: payment.status,
        });

        return "failed";
      }

      const amountRefunded = Number(payment.amount_refunded ?? 0);
      const remainingAmount = originalAmount - amountRefunded;

      if (remainingAmount <= 0) {
        const { error } = await supabaseAdmin
          .from("payment_attempts")
          .update({ status: "refunded" })
          .eq("razorpay_order_id", orderId)
          .eq("status", "refund_pending");

        if (error) {
          console.error("ALREADY REFUNDED STATUS UPDATE ERROR:", error);
          return "unknown";
        }

        return "already_refunded";
      }

      operation = await getOrCreateRefundOperation({
        sourceType: "stock_unavailable",
        sourceId: orderId,
        paymentId,
        amount: remainingAmount,
        reason:
          "Ramani order could not be completed because stock became unavailable.",
      });
    }

    if (
      operation.razorpay_payment_id !== paymentId ||
      operation.amount <= 0
    ) {
      console.error("STOCK REFUND OPERATION VALIDATION FAILED", {
        orderId,
        operationId: operation.id,
      });

      return "unknown";
    }

    if (operation.status === "processed") {
      const { error } = await supabaseAdmin
        .from("payment_attempts")
        .update({ status: "refunded" })
        .eq("razorpay_order_id", orderId)
        .eq("status", "refund_pending");

      if (error) {
        console.error("REFUNDED STATUS UPDATE ERROR:", error);
        return "unknown";
      }

      return "processed";
    }

    if (operation.status === "pending") return "pending";
    if (operation.status === "unknown") return "unknown";
    if (operation.status === "failed") return "failed";

    const result = await processRefundOperation(operation);

    if (result.status === "processed") {
      const { error } = await supabaseAdmin
        .from("payment_attempts")
        .update({ status: "refunded" })
        .eq("razorpay_order_id", orderId)
        .eq("status", "refund_pending");

      if (error) {
        console.error("PAYMENT ATTEMPT REFUNDED UPDATE ERROR:", error);
        return "unknown";
      }

      return "processed";
    }

    if (result.status === "pending") return "pending";
    if (result.status === "processing") return "processing";
    if (result.status === "unknown") return "unknown";
    if (result.status === "failed") return "failed";

    return "unknown";
  } catch (error) {
    console.error("STOCK REFUND PROCESSING ERROR:", error);
    return "unknown";
  }
}

async function handleCapturedPayment(
  payload: RazorpayWebhookPayload
): Promise<void> {
  const paymentEntity = payload?.payload?.payment?.entity;
  const orderEntity = payload?.payload?.order?.entity;

  const paymentId = paymentEntity?.id;
  const eventOrderId =
    paymentEntity?.order_id || orderEntity?.id;

  if (typeof paymentId !== "string" || !paymentId) {
    console.error("CAPTURED WEBHOOK MISSING PAYMENT ID:", {
      event: payload?.event,
      hasPaymentEntity: Boolean(paymentEntity),
      hasOrderEntity: Boolean(orderEntity),
    });

    throw new Error("Webhook is missing the payment ID.");
  }

  // Always verify payment details directly with Razorpay.
  const payment = await razorpay.payments.fetch(paymentId);

  // If the event does not contain an order ID, retrieve it from Razorpay.
  const orderId = eventOrderId || payment.order_id;

  if (typeof orderId !== "string" || !orderId) {
    throw new Error("Unable to resolve Razorpay order ID.");
  }

  if (
    payment.id !== paymentId ||
    payment.order_id !== orderId ||
    payment.status !== "captured"
  ) {
    throw new Error("Razorpay payment validation failed.");
  }

  const {
    data: attempt,
    error: attemptError,
  } = await supabaseAdmin
    .from("payment_attempts")
    .select("*")
    .eq("razorpay_order_id", orderId)
    .maybeSingle();

  if (attemptError) {
    throw new Error("Unable to fetch payment attempt.");
  }

  if (!attempt) {
    console.error("NO PAYMENT ATTEMPT FOUND FOR WEBHOOK:", orderId);
    // No matching Ramani checkout: acknowledge to avoid endless retries.
    return;
  }

  if (
    Number(payment.amount) !== Number(attempt.amount) ||
    payment.currency !== attempt.currency
  ) {
    throw new Error("Razorpay payment amount or currency mismatch.");
  }

  // Never overwrite an already-refunded or refund-pending payment.
  if (
    attempt.status === "refunded" ||
    attempt.status === "refund_pending"
  ) {
    return;
  }

  // Order completion has already happened. Ensure confirmation email
  // delivery can be retried through its existing helper.
  if (attempt.status === "completed") {
    const { data: existingOrder, error } = await supabaseAdmin
      .from("orders")
      .select("id")
      .eq("razorpay_order_id", orderId)
      .maybeSingle();

    if (error) {
      throw new Error("Unable to fetch completed order.");
    }

    if (existingOrder?.id) {
      await sendOrderConfirmationEmail(existingOrder.id);
    }

    return;
  }

  if (
    attempt.status === "paid" &&
    attempt.razorpay_payment_id &&
    attempt.razorpay_payment_id !== paymentId
  ) {
    throw new Error("Payment ID does not match the recorded payment.");
  }

  if (!["created", "failed", "paid"].includes(attempt.status)) {
    throw new Error(
      `Unexpected payment attempt status: ${attempt.status}`
    );
  }

  // A captured payment can arrive after a payment.failed event.
  // Captured is authoritative, so allow failed -> paid.
  if (attempt.status !== "paid") {
    const { data: updated, error } = await supabaseAdmin
      .from("payment_attempts")
      .update({
        razorpay_payment_id: paymentId,
        status: "paid",
      })
      .eq("razorpay_order_id", orderId)
      .eq("status", attempt.status)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error("Unable to record captured payment.");
    }

    if (!updated) {
      // Another request may have updated the attempt. Read its latest state.
      const { data: latest, error: latestError } = await supabaseAdmin
        .from("payment_attempts")
        .select("status, razorpay_payment_id")
        .eq("razorpay_order_id", orderId)
        .maybeSingle();

      if (latestError || !latest) {
        throw new Error("Unable to confirm latest payment status.");
      }

      if (
        latest.status === "refund_pending" ||
        latest.status === "refunded"
      ) {
        return;
      }

      if (
        latest.status !== "paid" &&
        latest.status !== "completed"
      ) {
        throw new Error("Payment attempt could not be updated.");
      }

      if (
        latest.razorpay_payment_id &&
        latest.razorpay_payment_id !== paymentId
      ) {
        throw new Error("Recorded payment ID does not match.");
      }
    }
  }

  // Existing database function handles stock validation and order creation.
  const { error: completionError } = await supabaseAdmin.rpc(
    "complete_paid_order",
    {
      p_razorpay_order_id: orderId,
    }
  );

  if (completionError) {
    const insufficientStock =
      completionError.message?.includes("INSUFFICIENT_STOCK:");

    if (!insufficientStock) {
      throw new Error(
        `Order completion failed: ${completionError.message}`
      );
    }

    const { error: refundStatusError } = await supabaseAdmin
      .from("payment_attempts")
      .update({ status: "refund_pending" })
      .eq("razorpay_order_id", orderId)
      .eq("status", "paid");

    if (refundStatusError) {
      throw new Error("Unable to mark payment as refund pending.");
    }

    const refundResult = await processPendingPaymentRefund(
      orderId,
      paymentId,
      Number(attempt.amount)
    );

    if (
      refundResult === "unknown" ||
      refundResult === "failed"
    ) {
      throw new Error(
        `Stock-unavailable refund needs attention: ${refundResult}`
      );
    }

    // "pending" and "processing" are legitimate asynchronous outcomes.
    // The existing refund operation tracks their status.
    return;
  }

  const {
    data: completedOrder,
    error: orderError,
  } = await supabaseAdmin
    .from("orders")
    .select("id")
    .eq("razorpay_order_id", orderId)
    .maybeSingle();

  if (orderError || !completedOrder) {
    throw new Error("Completed order could not be retrieved.");
  }

  await sendOrderConfirmationEmail(completedOrder.id);
}

async function handleFailedPayment(payload: RazorpayWebhookPayload): Promise<void> {
  const payment = payload?.payload?.payment?.entity;
  const orderId = payment?.order_id;

  if (typeof orderId !== "string" || !orderId) {
    // Some failure notifications may not contain an order ID.
    console.warn("Payment failure webhook has no order ID.");
    return;
  }

  // Only change an attempt that is still awaiting payment.
  // Never downgrade a captured or completed payment.
  const { error } = await supabaseAdmin
    .from("payment_attempts")
    .update({ status: "failed" })
    .eq("razorpay_order_id", orderId)
    .eq("status", "created");

  if (error) {
    throw new Error("Unable to record failed payment.");
  }
}
/**
 * Finds the existing refund operation for a Razorpay refund.
 * Dashboard-created refunds may not have their Razorpay refund ID stored yet,
 * so a unique payment-ID + exact-amount match is used as a safe fallback.
 * This helper never creates a refund operation or initiates a refund.
 */
async function findRefundOperation(
    refundId: string,
    paymentId: string,
    amount: number | null,
    notes?: Record<string, unknown>
): Promise<RefundOperationRecord> {
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from("refund_operations")
      .select("*")
      .eq("razorpay_refund_id", refundId)
      .maybeSingle();
  
    if (lookupError) {
      console.error("REFUND OPERATION LOOKUP ERROR:", lookupError);
      throw new Error("Unable to look up refund operation.");
    }
  
    let operation = existing;
  
    if (!operation) {
      if (
        amount === null ||
        !Number.isSafeInteger(amount) ||
        amount <= 0
      ) {
        throw new Error("Cannot match refund without a valid amount or stored refund ID.");
      }
  
      let query = supabaseAdmin
        .from("refund_operations")
        .select("*")
        .eq("razorpay_payment_id", paymentId)
        .eq("amount", amount)
        .is("razorpay_refund_id", null)
        .in("status", ["created", "unknown", "processing", "pending"]);
  
      // Match item-level refunds by the cancellation UUID carried in Razorpay notes.
      if (
        notes?.source_type === "order_item_cancellation" &&
        typeof notes.cancellation_id === "string"
      ) {
        query = query
          .eq("source_type", "order_item_cancellation")
          .eq("source_id", notes.cancellation_id);
      }
  
      const { data: candidates, error: candidateError } = await query.limit(2);
  
      if (candidateError) {
        console.error("REFUND OPERATION FALLBACK LOOKUP ERROR:", candidateError);
        throw new Error("Unable to find matching refund operation.");
      }
  
      if (!candidates || candidates.length !== 1) {
        console.error("REFUND OPERATION MATCH IS NOT UNIQUE:", {
          refundId,
          paymentId,
          amount,
          notes,
          matches: candidates?.length ?? 0,
        });
        throw new Error("No unique matching refund operation found.");
      }
  
      const candidate = candidates[0];
  
      const { data: attached, error: attachError } = await supabaseAdmin
        .from("refund_operations")
        .update({
          razorpay_refund_id: refundId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", candidate.id)
        .eq("razorpay_payment_id", paymentId)
        .eq("amount", amount)
        .is("razorpay_refund_id", null)
        .select("*")
        .maybeSingle();
  
      if (attachError) {
        console.error("REFUND ID ATTACH ERROR:", attachError);
        throw new Error("Unable to attach Razorpay refund ID.");
      }
  
      if (attached) {
        operation = attached;
      } else {
        // Another webhook delivery may have attached the ID concurrently.
        const { data: latest, error: latestError } = await supabaseAdmin
          .from("refund_operations")
          .select("*")
          .eq("razorpay_refund_id", refundId)
          .maybeSingle();
  
        if (latestError || !latest) {
          throw new Error("Unable to confirm attached Razorpay refund ID.");
        }
  
        operation = latest;
      }
    }
  
    if (
      operation.razorpay_payment_id !== paymentId ||
      operation.razorpay_refund_id !== refundId ||
      (amount !== null && Number(operation.amount) !== amount)
    ) {
      throw new Error("Refund details do not match the operation.");
    }
  
    return operation;
  }
  
  async function handleRefundCreated(payload: RazorpayWebhookPayload): Promise<void> {
    const refund = payload?.payload?.refund?.entity;

    if (!refund) {
        throw new Error("Missing refund entity in webhook payload.");
      }
  
    const refundId = refund?.id;
    const paymentId = refund?.payment_id;
  
    if (
      typeof refundId !== "string" ||
      typeof paymentId !== "string" ||
      !Number.isSafeInteger(Number(refund.amount)) ||
      Number(refund.amount) <= 0
    ) {
      throw new Error("Invalid created refund webhook payload.");
    }
  
    const operation = await findRefundOperation(
      refundId,
      paymentId,
      Number(refund.amount),
      refund.notes
    );
  
    // A delayed created event must never downgrade a completed or failed refund.
    if (["processed", "failed"].includes(operation.status)) {
      return;
    }
  
    const { data: updated, error: updateError } =
      await supabaseAdmin
        .from("refund_operations")
        .update({
          status: "pending",
          razorpay_status: refund.status ?? "pending",
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", operation.id)
        .eq("razorpay_refund_id", refundId)
        .in("status", ["created", "unknown", "processing", "pending"])
        .select("id")
        .maybeSingle();
  
    if (updateError) {
      console.error("CREATED REFUND UPDATE ERROR:", updateError);
      throw new Error("Unable to update created refund.");
    }
  
    if (!updated) {
      const { data: latest, error: latestError } =
        await supabaseAdmin
          .from("refund_operations")
          .select("status")
          .eq("id", operation.id)
          .maybeSingle();
  
      if (
        latestError ||
        !["pending", "processed", "failed"].includes(latest?.status)
      ) {
        throw new Error("Unable to confirm created refund status.");
      }
    }
  }
  
  async function handleRefundFailed(payload: RazorpayWebhookPayload): Promise<void> {
    const refund = payload?.payload?.refund?.entity;

    if (!refund) {
        throw new Error("Missing refund entity in webhook payload.");
      }
  
    const refundId = refund?.id;
    const paymentId = refund?.payment_id;
  
    if (
      typeof refundId !== "string" ||
      typeof paymentId !== "string"
    ) {
      throw new Error("Invalid failed refund webhook payload.");
    }
  
    const refundAmount =
      refund.amount == null ? null : Number(refund.amount);
  
    if (
      refundAmount !== null &&
      (!Number.isSafeInteger(refundAmount) || refundAmount <= 0)
    ) {
      throw new Error("Invalid failed refund amount.");
    }
  
    const operation = await findRefundOperation(
      refundId,
      paymentId,
      refundAmount,
      refund.notes
    );
  
    // Never downgrade a completed refund.
    if (operation.status === "processed") {
      return;
    }
  
    if (
      operation.status === "failed" &&
      operation.source_type !== "order_item_cancellation"
    ) {
      return;
    }
  
    const { data: updated, error: updateError } =
      await supabaseAdmin
        .from("refund_operations")
        .update({
          status: "failed",
          razorpay_status: "failed",
          last_error:
            refund.error_description ??
            refund.error_reason ??
            "Razorpay reported that the refund failed.",
          processing_token: null,
          processing_started_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", operation.id)
        .eq("razorpay_refund_id", refundId)
        .in("status", ["created", "unknown", "processing", "pending"])
        .select("id")
        .maybeSingle();
  
    if (updateError) {
      console.error("FAILED REFUND UPDATE ERROR:", updateError);
      throw new Error("Unable to update failed refund.");
    }
  
    if (!updated) {
      const { data: latest, error: latestError } =
        await supabaseAdmin
          .from("refund_operations")
          .select("status")
          .eq("id", operation.id)
          .maybeSingle();
  
      if (latestError || !["failed", "processed"].includes(latest?.status)) {
        throw new Error("Unable to confirm failed refund status.");
      }
    }
  
    // Keep the order as Refund Pending for manual review.
    // Do not mark the order as Refunded when Razorpay reports failure.
    if (operation.source_type === "order_item_cancellation") {
      const { error } = await supabaseAdmin
        .from("order_item_cancellations")
        .update({
          status: "failed",
          refund_operation_id: operation.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", operation.source_id);
  
      if (error) {
        console.error("ITEM CANCELLATION REFUND FAILURE UPDATE:", error);
        throw new Error("Unable to update item cancellation refund status.");
      }
    }
  }
  
async function handleRefundProcessed(payload: RazorpayWebhookPayload): Promise<void> {
    const refund = payload?.payload?.refund?.entity;

    if (!refund) {
        throw new Error("Missing refund entity in webhook payload.");
      }
  
    const refundId = refund?.id;
    const paymentId = refund?.payment_id;
  
    if (
      typeof refundId !== "string" ||
      typeof paymentId !== "string" ||
      refund?.status !== "processed"
    ) {
      throw new Error("Invalid processed refund webhook payload.");
    }
  
    const refundAmount = Number(refund.amount);
  
    if (!Number.isSafeInteger(refundAmount) || refundAmount <= 0) {
      throw new Error("Invalid processed refund amount.");
    }
  
    const operation = await findRefundOperation(
      refundId,
      paymentId,
      refundAmount,
      refund.notes
    );
  
    // Never downgrade an already processed refund.
    if (operation.status !== "processed") {
      if (
        !["pending", "processing", "unknown"].includes(
          operation.status
        )
      ) {
        throw new Error(
          `Unexpected refund operation status: ${operation.status}`
        );
      }
  
      const { data: updated, error: updateError } =
        await supabaseAdmin
          .from("refund_operations")
          .update({
            status: "processed",
            razorpay_status: "processed",
            last_error: null,
            completed_at: new Date().toISOString(),
            processing_token: null,
            processing_started_at: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", operation.id)
          .eq("razorpay_refund_id", refundId)
          .in("status", ["pending", "processing", "unknown"])
          .select("id")
          .maybeSingle();
  
      if (updateError) {
        console.error(
          "REFUND OPERATION UPDATE ERROR:",
          updateError
        );
  
        throw new Error(
          "Unable to update processed refund operation."
        );
      }
  
      if (!updated) {
        const { data: latest, error: latestError } =
          await supabaseAdmin
            .from("refund_operations")
            .select("status")
            .eq("id", operation.id)
            .maybeSingle();
  
        if (
          latestError ||
          latest?.status !== "processed"
        ) {
          throw new Error(
            "Unable to confirm processed refund operation."
          );
        }
      }
    }
  
    // Synchronize full-order and item-level refunds.
    let fullyRefundedOrder = false;
  
    if (operation.source_type === "order_cancellation") {
      const orderId = Number(operation.source_id);
  
      if (!Number.isInteger(orderId) || orderId <= 0) {
        throw new Error(
          "Invalid cancellation order ID in refund operation."
        );
      }
  
      fullyRefundedOrder = await reconcileOrderRefundStatus(
        orderId,
        paymentId
      );
    } else if (
      operation.source_type === "order_item_cancellation"
    ) {
        console.log("[LOCAL WEBHOOK] Refund processed:", {
            refundId,
            paymentId,
            operationId: operation.id,
            sourceType: operation.source_type,
            sourceId: operation.source_id,
          });
      const { data: cancellation, error } =
        await supabaseAdmin
          .from("order_item_cancellations")
          .update({
            status: "refunded",
            refund_operation_id: operation.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", operation.source_id)
          .select("id, order_id")
          .maybeSingle();
          console.log("[LOCAL WEBHOOK] Cancellation update result:", {
            cancellation,
            error,
          });
  
      if (error || !cancellation) {
        console.error(
          "ITEM CANCELLATION REFUND UPDATE ERROR:",
          error
        );
  
        throw new Error(
          "Unable to update item cancellation refund."
        );
      }
  
      // Recheck the entire payment after an item refund.
      fullyRefundedOrder = await reconcileOrderRefundStatus(
        Number(cancellation.order_id),
        paymentId
      );
    }
  
    // Update payment attempt only when appropriate.
    if (
      operation.source_type === "stock_unavailable" ||
      (
        operation.source_type === "order_cancellation" &&
        fullyRefundedOrder
      )
    ) {
      const allowedAttemptStatuses =
        operation.source_type === "stock_unavailable"
          ? ["refund_pending"]
          : ["completed", "refund_pending"];
  
      const { error: attemptError } = await supabaseAdmin
        .from("payment_attempts")
        .update({ status: "refunded" })
        .eq("razorpay_payment_id", paymentId)
        .in("status", allowedAttemptStatuses);
  
      if (attemptError) {
        console.error(
          "REFUNDED PAYMENT ATTEMPT UPDATE ERROR:",
          attemptError
        );
  
        throw new Error(
          "Unable to update refunded payment attempt."
        );
      }
    }
  }
  



  async function reconcileOrderRefundStatus(
    orderId: number,
    paymentId: string
  ): Promise<boolean> {
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("id, total, order_status, payment_status")
      .eq("id", orderId)
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();
  
    if (error || !order) {
      throw new Error(
        "Unable to retrieve order for refund reconciliation."
      );
    }
  
    // Only fully cancelled orders can receive the parent
    // order-level Refunded status through this reconciliation.
    if (order.order_status !== "Cancelled") {
      return order.payment_status === "Refunded";
    }
  
    const originalAmount = Math.round(Number(order.total) * 100);
  
    if (
      !Number.isSafeInteger(originalAmount) ||
      originalAmount <= 0
    ) {
      throw new Error("Invalid original order amount.");
    }
  
    // Always verify the latest refund amount directly with Razorpay.
    const payment = await razorpay.payments.fetch(paymentId);
  
    const amountRefunded = Number(payment.amount_refunded ?? 0);
  
    if (
      !Number.isSafeInteger(amountRefunded) ||
      amountRefunded < originalAmount
    ) {
      return false;
    }
  
    // Update regardless of the previous payment_status or refund_status.
    const { data: updated, error: updateError } =
      await supabaseAdmin
        .from("orders")
        .update({
          payment_status: "Refunded",
          refund_status: "refunded",
          refund_error: null,
          refund_processing_token: null,
          refund_processing_until: null,
        })
        .eq("id", orderId)
        .eq("razorpay_payment_id", paymentId)
        .eq("order_status", "Cancelled")
        .select("id")
        .maybeSingle();
  
    if (updateError) {
      throw new Error("Unable to update fully refunded order.");
    }
  
    // Another webhook may already have completed the update.
    if (!updated) {
      const { data: latest, error: latestError } =
        await supabaseAdmin
          .from("orders")
          .select("payment_status")
          .eq("id", orderId)
          .maybeSingle();
  
      if (latestError || latest?.payment_status !== "Refunded") {
        throw new Error(
          "Unable to confirm fully refunded order status."
        );
      }
    }
  
    return true;
  }
  
  
  
  export async function POST(req: NextRequest) {
    let eventRowId: number | null = null;
  
    try {
      const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
      const signature = req.headers.get("x-razorpay-signature");
      const eventId = req.headers.get("x-razorpay-event-id");
  
      if (!secret) {
        console.error("RAZORPAY_WEBHOOK_SECRET IS MISSING");
        return NextResponse.json(
          { error: "Webhook configuration error." },
          { status: 500 }
        );
      }
  
      if (!signature || !eventId) {
        return NextResponse.json(
          { error: "Missing webhook signature or event ID." },
          { status: 400 }
        );
      }
  
      // Read the raw body before parsing JSON. Razorpay signs these exact bytes.
      const rawBody = await req.text();
  
      if (!verifyWebhookSignature(rawBody, signature, secret)) {
        console.error("INVALID RAZORPAY WEBHOOK SIGNATURE");
  
        return NextResponse.json(
          { error: "Invalid webhook signature." },
          { status: 400 }
        );
      }
  
      let payload: RazorpayWebhookPayload;
  
      try {
        const parsed: unknown = JSON.parse(rawBody);
      
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          return NextResponse.json(
            { error: "Invalid JSON payload." },
            { status: 400 }
          );
        }
      
        payload = parsed as RazorpayWebhookPayload;
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON payload." },
          { status: 400 }
        );
      }
  
      const eventType = payload?.event;
  
      if (typeof eventType !== "string" || !eventType) {
        return NextResponse.json(
          { error: "Missing webhook event type." },
          { status: 400 }
        );
      }
  
      // First delivery: insert and claim the event in one operation.
      const { data: inserted, error: insertError } = await supabaseAdmin
        .from("razorpay_webhook_events")
        .insert({
          event_id: eventId,
          event_type: eventType,
          payload,
          status: "processing",
          attempts: 1,
          updated_at: new Date().toISOString(),
        })
        .select("id")
        .maybeSingle();
  
      if (!insertError && inserted) {
        eventRowId = inserted.id;
      } else {
        if (insertError?.code !== "23505") {
          console.error("WEBHOOK EVENT INSERT ERROR:", insertError);
          throw new Error("Unable to record webhook event.");
        }
  
        // Duplicate delivery: inspect the existing event.
        const { data: existing, error: existingError } = await supabaseAdmin
          .from("razorpay_webhook_events")
          .select("id, status, attempts, updated_at")
          .eq("event_id", eventId)
          .maybeSingle();
  
        if (existingError || !existing) {
          throw new Error("Unable to retrieve existing webhook event.");
        }
  
        if (existing.status === "processed") {
          return NextResponse.json({ received: true, duplicate: true });
        }
  
        const staleBefore = new Date(
          Date.now() - 5 * 60 * 1000
        ).toISOString();
  
        let claimQuery = supabaseAdmin
          .from("razorpay_webhook_events")
          .update({
            status: "processing",
            attempts: Number(existing.attempts ?? 0) + 1,
            payload,
            updated_at: new Date().toISOString(),
            processing_error: null,
          })
          .eq("id", existing.id);
  
        if (
          existing.status === "failed" ||
          existing.status === "received"
        ) {
          claimQuery = claimQuery.eq("status", existing.status);
        } else if (existing.status === "processing") {
          claimQuery = claimQuery
            .eq("status", "processing")
            .lt("updated_at", staleBefore);
        } else {
          return NextResponse.json({
            received: true,
            duplicate: true,
          });
        }
  
        const { data: claimed, error: claimError } =
          await claimQuery.select("id").maybeSingle();
  
        if (claimError) {
          throw new Error("Unable to claim webhook event.");
        }
  
        if (!claimed) {
          // Another delivery is already processing this event.
          return NextResponse.json({
            received: true,
            duplicate: true,
            processing: true,
          });
        }
  
        eventRowId = claimed.id;
      }
          // Process only the events configured for this integration.
    switch (eventType) {
        case "payment.captured":
        case "order.paid":
          await handleCapturedPayment(payload);
          break;
  
        case "payment.failed":
          await handleFailedPayment(payload);
          break;
  
        case "refund.created":
          await handleRefundCreated(payload);
          break;
  
        case "refund.processed":
          await handleRefundProcessed(payload);
          break;
  
        case "refund.failed":
          await handleRefundFailed(payload);
          break;
  
        default:
          console.log("Ignoring unsupported Razorpay event:", eventType);
          break;
      }
  
      const { error: processedError } = await supabaseAdmin
        .from("razorpay_webhook_events")
        .update({
          status: "processed",
          processed_at: new Date().toISOString(),
          processing_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", eventRowId);
  
      if (processedError) {
        throw new Error("Unable to mark webhook event as processed.");
      }
  
      return NextResponse.json({ received: true });
    } catch (error) {
      console.error("RAZORPAY WEBHOOK ERROR:", error);
  
      if (eventRowId !== null) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown webhook processing error";
  
        const { error: saveError } = await supabaseAdmin
          .from("razorpay_webhook_events")
          .update({
            status: "failed",
            processing_error: message.slice(0, 1000),
            updated_at: new Date().toISOString(),
          })
          .eq("id", eventRowId);
  
        if (saveError) {
          console.error("WEBHOOK FAILURE STATUS SAVE ERROR:", saveError);
        }
      }
  
      return NextResponse.json(
        { error: "Webhook processing failed." },
        { status: 500 }
      );
    }
  }