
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
  | { status: "processed" }
  | { status: "already_refunded" }
  | { status: "processing" }
  | { status: "pending" }
  | { status: "unknown" }
  | { status: "failed" };

/**
 * Processes or retrieves the existing stock-unavailable refund.
 * Reuses the original refund operation and idempotency key.
 */
async function processPendingPaymentRefund(
  razorpayOrderId: string,
  paymentId: string,
  originalAmount: number
): Promise<StockRefundResult> {
  try {
    let operation = await getRefundOperation(
      "stock_unavailable",
      razorpayOrderId
    );

    if (!operation) {
      const payment = await razorpay.payments.fetch(paymentId);

      if (
        payment.order_id !== razorpayOrderId ||
        payment.status !== "captured"
      ) {
        console.error("STOCK REFUND PAYMENT VALIDATION FAILED", {
          razorpayOrderId,
          paymentId,
          paymentOrderId: payment.order_id,
          paymentStatus: payment.status,
        });

        return { status: "failed" };
      }

      const amountRefunded = Number(
        payment.amount_refunded ?? 0
      );

      const remainingAmount =
        originalAmount - amountRefunded;

      if (remainingAmount <= 0) {
        const { error } = await supabaseAdmin
          .from("payment_attempts")
          .update({ status: "refunded" })
          .eq("razorpay_order_id", razorpayOrderId)
          .eq("status", "refund_pending");

        if (error) {
          console.error(
            "ALREADY REFUNDED PAYMENT STATUS UPDATE ERROR:",
            error
          );

          return { status: "unknown" };
        }

        return { status: "already_refunded" };
      }

      operation = await getOrCreateRefundOperation({
        sourceType: "stock_unavailable",
        sourceId: razorpayOrderId,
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
        razorpayOrderId,
        operationId: operation.id,
      });

      return { status: "unknown" };
    }

    if (operation.status === "processed") {
      const { error } = await supabaseAdmin
        .from("payment_attempts")
        .update({ status: "refunded" })
        .eq("razorpay_order_id", razorpayOrderId)
        .eq("status", "refund_pending");

      if (error) {
        console.error(
          "REFUNDED PAYMENT STATUS UPDATE ERROR:",
          error
        );

        return { status: "unknown" };
      }

      return { status: "processed" };
    }

    if (operation.status === "pending") {
      return { status: "pending" };
    }

    if (operation.status === "failed") {
      return { status: "failed" };
    }


    const result = await processRefundOperation(operation);

    if (result.status === "processed") {
      const { error } = await supabaseAdmin
        .from("payment_attempts")
        .update({ status: "refunded" })
        .eq("razorpay_order_id", razorpayOrderId)
        .eq("status", "refund_pending");

      if (error) {
        console.error(
          "PAYMENT ATTEMPT REFUNDED UPDATE ERROR:",
          error
        );

        return { status: "unknown" };
      }

      return { status: "processed" };
    }

    if (result.status === "pending") {
      return { status: "pending" };
    }

    if (result.status === "unknown") {
      return { status: "unknown" };
    }

    if (result.status === "processing") {
      return { status: "processing" };
    }

    return { status: "failed" };
  } catch (error) {
    console.error("STOCK REFUND PROCESSING ERROR:", error);
    return { status: "unknown" };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const razorpayOrderId = body.razorpay_order_id;
    const razorpayPaymentId = body.razorpay_payment_id;
    const razorpaySignature = body.razorpay_signature;

    /*
     * 1. Validate Razorpay order ID.
     */
    if (
      typeof razorpayOrderId !== "string" ||
      !razorpayOrderId.trim()
    ) {
      return NextResponse.json(
        { error: "Missing Razorpay order ID." },
        { status: 400 }
      );
    }

    /*
     * 2. Fetch payment attempt.
     */
    const {
      data: paymentAttempt,
      error: attemptError,
    } = await supabaseAdmin
      .from("payment_attempts")
      .select("*")
      .eq("razorpay_order_id", razorpayOrderId)
      .maybeSingle();

    if (attemptError) {
      console.error(
        "PAYMENT ATTEMPT FETCH ERROR:",
        attemptError
      );

      return NextResponse.json(
        { error: "Unable to verify payment." },
        { status: 500 }
      );
    }

    if (!paymentAttempt) {
      return NextResponse.json(
        { error: "Payment attempt not found." },
        { status: 404 }
      );
    }

    const storedPaymentId =
      paymentAttempt.razorpay_payment_id;

    /*
     * 3. Already refunded.
     */
    if (paymentAttempt.status === "refunded") {
      return NextResponse.json(
        {
          success: false,
          verified: true,
          refunded: true,
          error:
            "Payment was received, but the order could not be completed because the item became unavailable. The payment has been refunded.",
          razorpayOrderId,
          razorpayPaymentId: storedPaymentId || null,
        },
        { status: 409 }
      );
    }

    /*
     * 4. Recover existing pending refund.
     */
    if (paymentAttempt.status === "refund_pending") {
      if (!storedPaymentId) {
        console.error(
          "REFUND PENDING BUT PAYMENT ID IS MISSING:",
          razorpayOrderId
        );

        return NextResponse.json(
          {
            error:
              "Payment refund requires support assistance because the payment ID is missing.",
            paymentVerified: true,
            refundPending: true,
            razorpayOrderId,
          },
          { status: 500 }
        );
      }

      const result = await processPendingPaymentRefund(
        razorpayOrderId,
        storedPaymentId,
        Number(paymentAttempt.amount)
      );

      if (
        result.status === "processed" ||
        result.status === "already_refunded"
      ) {
        return NextResponse.json(
          {
            success: false,
            verified: true,
            refunded: true,
            error:
              "Payment was received, but the item became unavailable. Your payment has been refunded.",
            razorpayOrderId,
            razorpayPaymentId: storedPaymentId,
          },
          { status: 409 }
        );
      }

      if (result.status === "processing") {
        return NextResponse.json(
          {
            success: false,
            verified: true,
            refundPending: true,
            error: "Refund is already being processed.",
            razorpayOrderId,
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          error:
            result.status === "pending"
              ? "Refund is still being processed by Razorpay. Please check again later."
              : result.status === "unknown"
                ? "Your refund requires verification. Please contact support."
                : "Payment was successful, but the refund could not be completed automatically. Please contact support.",
          paymentVerified: true,
          refundPending: true,
          razorpayOrderId,
        },
        { status: 500 }
      );
    }

    /*
     * 5. Already completed.
     */
    if (paymentAttempt.status === "completed") {
      const {
        data: existingOrder,
        error: existingOrderError,
      } = await supabaseAdmin
        .from("orders")
        .select(
          "id, order_number, customer_access_token"
        )
        .eq("razorpay_order_id", razorpayOrderId)
        .maybeSingle();

      if (existingOrderError) {
        console.error(
          "EXISTING ORDER FETCH ERROR:",
          existingOrderError
        );

        return NextResponse.json(
          { error: "Unable to load completed order." },
          { status: 500 }
        );
      }

      if (existingOrder?.id) {
        await sendOrderConfirmationEmail(existingOrder.id);
      }

      return NextResponse.json({
        success: true,
        verified: true,
        completed: true,
        alreadyCompleted: true,
        razorpayOrderId,
        razorpayPaymentId: storedPaymentId || null,
        orderId: existingOrder?.id ?? null,
        orderNumber: existingOrder?.order_number ?? null,
        customerAccessToken:
          existingOrder?.customer_access_token ?? null,
      });
    }

    /*
     * 6. Validate payment verification details.
     */
    if (
      typeof razorpayPaymentId !== "string" ||
      typeof razorpaySignature !== "string" ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return NextResponse.json(
        { error: "Missing payment verification details." },
        { status: 400 }
      );
    }

    /*
     * 7. Verify Razorpay signature.
     */
    if (paymentAttempt.status !== "paid") {
      const secret = process.env.RAZORPAY_KEY_SECRET;

      if (!secret) {
        console.error("RAZORPAY_KEY_SECRET IS MISSING");

        return NextResponse.json(
          { error: "Payment verification configuration error." },
          { status: 500 }
        );
      }

      const generatedSignature = crypto
        .createHmac("sha256", secret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      const signatureBuffer = Buffer.from(
        generatedSignature,
        "hex"
      );

      const suppliedSignatureBuffer = Buffer.from(
        razorpaySignature,
        "hex"
      );

      if (
        signatureBuffer.length !== suppliedSignatureBuffer.length ||
        !crypto.timingSafeEqual(
          signatureBuffer,
          suppliedSignatureBuffer
        )
      ) {
        console.error("INVALID RAZORPAY SIGNATURE");

        return NextResponse.json(
          { error: "Payment verification failed." },
          { status: 400 }
        );
      }

      /*
       * 8. Fetch payment from Razorpay.
       */
      const payment =
        await razorpay.payments.fetch(razorpayPaymentId);

      if (payment.order_id !== razorpayOrderId) {
        console.error("PAYMENT ORDER ID MISMATCH");

        return NextResponse.json(
          { error: "Payment does not belong to this order." },
          { status: 400 }
        );
      }

      /*
       * 9. Verify amount.
       */
      if (
        Number(payment.amount) !==
        Number(paymentAttempt.amount)
      ) {
        console.error("PAYMENT AMOUNT MISMATCH", {
          expected: paymentAttempt.amount,
          received: payment.amount,
        });

        return NextResponse.json(
          { error: "Payment amount mismatch." },
          { status: 400 }
        );
      }

      /*
       * 10. Verify currency.
       */
      if (payment.currency !== paymentAttempt.currency) {
        console.error("PAYMENT CURRENCY MISMATCH");

        return NextResponse.json(
          { error: "Payment currency mismatch." },
          { status: 400 }
        );
      }

      /*
       * 11. Payment must be captured.
       */
      if (payment.status !== "captured") {
        console.error(
          "PAYMENT NOT CAPTURED:",
          payment.status
        );

        return NextResponse.json(
          {
            error:
              `Payment is not captured. Current status: ${payment.status}`,
          },
          { status: 400 }
        );
      }

      /*
       * 12. Save verified payment.
       */
      const {
        data: updatedAttempt,
        error: updateError,
      } = await supabaseAdmin
        .from("payment_attempts")
        .update({
          razorpay_payment_id: razorpayPaymentId,
          status: "paid",
        })
        .eq("razorpay_order_id", razorpayOrderId)
        .eq("status", paymentAttempt.status)
        .select("id")
        .maybeSingle();

      if (updateError || !updatedAttempt) {
        console.error(
          "PAYMENT ATTEMPT UPDATE ERROR:",
          updateError
        );

        return NextResponse.json(
          {
            error:
              "Payment was received but could not be recorded. Please contact support.",
          },
          { status: 500 }
        );
      }

      paymentAttempt.razorpay_payment_id =
        razorpayPaymentId;
      paymentAttempt.status = "paid";
    } else if (
      storedPaymentId &&
      storedPaymentId !== razorpayPaymentId
    ) {
      return NextResponse.json(
        { error: "Payment ID does not match the recorded payment." },
        { status: 400 }
      );
    }

    /*
     * 13. Complete ecommerce order.
     */
    const {
      data: completionResult,
      error: completionError,
    } = await supabaseAdmin.rpc(
      "complete_paid_order",
      {
        p_razorpay_order_id: razorpayOrderId,
      }
    );

    /*
     * 14. Handle insufficient stock.
     */
    if (completionError) {
      console.error(
        "ORDER COMPLETION ERROR:",
        completionError
      );

      const isInsufficientStock =
        completionError.message?.includes(
          "INSUFFICIENT_STOCK:"
        );

      if (isInsufficientStock) {
        const {
          data: refundPendingAttempt,
          error: refundPendingError,
        } = await supabaseAdmin
          .from("payment_attempts")
          .update({
            status: "refund_pending",
          })
          .eq("razorpay_order_id", razorpayOrderId)
          .eq("status", "paid")
          .select("id")
          .maybeSingle();

        if (refundPendingError) {
          console.error(
            "REFUND PENDING UPDATE ERROR:",
            refundPendingError
          );

          return NextResponse.json(
            {
              error:
                "Payment was successful, but the order could not be completed. Please contact support.",
              paymentVerified: true,
              razorpayOrderId,
            },
            { status: 500 }
          );
        }

        // A concurrent request may already have changed the status.
        if (!refundPendingAttempt) {
          const { data: latestAttempt, error: latestError } =
            await supabaseAdmin
              .from("payment_attempts")
              .select("status")
              .eq("razorpay_order_id", razorpayOrderId)
              .maybeSingle();

          if (latestError || !latestAttempt) {
            return NextResponse.json(
              {
                error: "Unable to determine payment status.",
                paymentVerified: true,
                razorpayOrderId,
              },
              { status: 500 }
            );
          }

          if (latestAttempt.status === "refunded") {
            return NextResponse.json(
              {
                success: false,
                verified: true,
                refunded: true,
                razorpayOrderId,
              },
              { status: 409 }
            );
          }

          if (latestAttempt.status !== "refund_pending") {
            return NextResponse.json(
              {
                error: "Payment requires support assistance.",
                paymentVerified: true,
                razorpayOrderId,
              },
              { status: 500 }
            );
          }
        }

        const trustedPaymentId =
          paymentAttempt.razorpay_payment_id;

        if (!trustedPaymentId) {
          console.error(
            "TRUSTED PAYMENT ID MISSING FOR REFUND:",
            razorpayOrderId
          );

          return NextResponse.json(
            {
              error:
                "Payment was successful, but the refund requires support assistance.",
              paymentVerified: true,
              refundPending: true,
              razorpayOrderId,
            },
            { status: 500 }
          );
        }

        const result = await processPendingPaymentRefund(
          razorpayOrderId,
          trustedPaymentId,
          Number(paymentAttempt.amount)
        );

        if (
          result.status === "processed" ||
          result.status === "already_refunded"
        ) {
          return NextResponse.json(
            {
              success: false,
              verified: true,
              refunded: true,
              error:
                "Payment was received, but the item became unavailable. Your payment has been refunded.",
              razorpayOrderId,
              razorpayPaymentId: trustedPaymentId,
            },
            { status: 409 }
          );
        }

        if (result.status === "processing") {
          return NextResponse.json(
            {
              success: false,
              verified: true,
              refundPending: true,
              error: "Refund is already being processed.",
              razorpayOrderId,
            },
            { status: 409 }
          );
        }

        return NextResponse.json(
          {
            error:
              result.status === "pending"
                ? "Refund is still being processed by Razorpay. Please check again later."
                : result.status === "unknown"
                  ? "Your refund requires verification. Please contact support."
                  : "Payment was successful, but the refund could not be completed automatically. Please contact support.",
            paymentVerified: true,
            refundPending: true,
            razorpayOrderId,
          },
          { status: 500 }
        );
      }

      /*
       * Other database errors are not automatically refunded.
       */
      return NextResponse.json(
        {
          error:
            "Payment was successful, but we could not complete the order. Please contact support.",
          paymentVerified: true,
          razorpayOrderId,
        },
        { status: 500 }
      );
    }

    /*
     * 15. Fetch completed order.
     */
    const {
      data: completedOrder,
      error: orderFetchError,
    } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, customer_access_token"
      )
      .eq("razorpay_order_id", razorpayOrderId)
      .maybeSingle();

    if (orderFetchError) {
      console.error(
        "COMPLETED ORDER FETCH ERROR:",
        orderFetchError
      );

      return NextResponse.json(
        {
          error:
            "Order was completed, but order details could not be loaded. Please refresh and try again.",
          paymentVerified: true,
          orderCompleted: true,
          razorpayOrderId,
        },
        { status: 500 }
      );
    }

    if (!completedOrder) {
      return NextResponse.json(
        {
          error:
            "Order was completed, but order details could not be found.",
          paymentVerified: true,
          orderCompleted: true,
          razorpayOrderId,
        },
        { status: 500 }
      );
    }

    await sendOrderConfirmationEmail(completedOrder.id);

    /*
     * 16. Success response.
     */
    return NextResponse.json({
      success: true,
      verified: true,
      completed: true,
      alreadyCompleted:
        completionResult?.already_completed ?? false,
      razorpayOrderId,
      razorpayPaymentId:
        paymentAttempt.razorpay_payment_id ||
        razorpayPaymentId,
      orderId: completedOrder.id,
      orderNumber: completedOrder.order_number,
      customerAccessToken:
        completedOrder.customer_access_token,
    });
  } catch (error) {
    console.error(
      "PAYMENT VERIFICATION ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to verify payment. Please try again.",
      },
      { status: 500 }
    );
  }
}
