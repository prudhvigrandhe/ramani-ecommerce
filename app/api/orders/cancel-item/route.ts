
import { NextRequest, NextResponse } from "next/server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { razorpay } from "@/lib/razorpay";

import {
  getOrCreateRefundOperation,
  getRefundOperation,
} from "@/lib/orders/refund-operation";

import { processRefundOperation } from "@/lib/orders/process-refund-operation";
import { requireAdmin } from "@/lib/admin/auth";

type RefundStatus =
  | "processed"
  | "pending"
  | "processing"
  | "unknown"
  | "failed";

type CancellationStatus =
  | "refunded"
  | "pending"
  | "processing"
  | "failed";

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}



async function updateCancellation(
    cancellationId: string,
    status: RefundStatus,
    operationId: string
  ) {
    const cancellationStatus: CancellationStatus =
      status === "processed"
        ? "refunded"
        : status === "unknown"
          ? "processing"
          : status;
  
    // Atomic protection: never overwrite a refunded cancellation.
    const { error } = await supabaseAdmin
      .from("order_item_cancellations")
      .update({
        status: cancellationStatus,
        refund_operation_id: operationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", cancellationId)
      .neq("status", "refunded");
  
    if (error) {
      console.error(
        "ITEM CANCELLATION STATUS UPDATE ERROR:",
        error
      );
  
      throw new Error("Unable to update cancellation status.");
    }
  }
  
  

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const orderId = Number(body.orderId);
    const orderItemId = Number(body.orderItemId);
    const quantity = Number(body.quantity);
    const token = body.token;
    const requestId = body.requestId;

    // Validate order ID.
    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "Invalid order." },
        { status: 400 }
      );
    }

    if (!isUuid(requestId)) {
        return NextResponse.json(
          { error: "Invalid cancellation request ID." },
          { status: 400 }
        );
      }

    // Validate order item ID.
    if (
      !Number.isSafeInteger(orderItemId) ||
      orderItemId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid order item." },
        { status: 400 }
      );
    }

    // Validate cancellation quantity.
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: "Invalid cancellation quantity." },
        { status: 400 }
      );
    }

        // Verify either admin authentication or customer order token.
        // Verify either admin authentication or customer order token.
const isAdminRequest = body.admin === true;

let orderQuery = supabaseAdmin
  .from("orders")
  .select(
    "id, order_status, payment_status, customer_access_token, razorpay_payment_id"
  )
  .eq("id", orderId);

if (isAdminRequest) {
  await requireAdmin();
} else {
  if (typeof token !== "string" || !token.trim()) {
    return NextResponse.json(
      { error: "Order access token is required." },
      { status: 400 }
    );
  }

  orderQuery = orderQuery.eq(
    "customer_access_token",
    token
  );
}

const { data: verifiedOrder, error: orderError } =
  await orderQuery.maybeSingle();

if (orderError) {
  console.error(
    "ITEM CANCELLATION ORDER LOOKUP ERROR:",
    orderError
  );

  return NextResponse.json(
    { error: "Unable to verify your order." },
    { status: 500 }
  );
}

if (!verifiedOrder) {
  return NextResponse.json(
    {
      error: isAdminRequest
        ? "Order not found."
        : "You are not authorized to cancel this order.",
    },
    { status: isAdminRequest ? 404 : 403 }
  );
}
const order = verifiedOrder;
    
    // Only Pending and Confirmed orders can be cancelled.
    if (
      order.order_status !== "Pending" &&
      order.order_status !== "Confirmed"
    ) {
      return NextResponse.json(
        {
          error: `This order cannot be cancelled because it is already ${order.order_status}.`,
        },
        { status: 409 }
      );
    }

    // Prepare cancellation atomically in Supabase.
    const {
      data: cancellation,
      error: cancellationError,
    } = await supabaseAdmin.rpc(
      "prepare_order_item_cancellation",
      {
        p_order_id: orderId,
        p_order_item_id: orderItemId,
        p_quantity: quantity,
        p_request_id: requestId,
        p_reason: isAdminRequest
  ? "Ramani item cancellation requested by admin."
  : "Ramani item cancellation requested by customer.",
      }
    );

    if (cancellationError) {
      console.error(
        "ITEM CANCELLATION RPC ERROR:",
        cancellationError
      );

      const message = cancellationError.message ?? "";

      if (message.includes("ORDER_NOT_FOUND")) {
        return NextResponse.json(
          { error: "Order not found." },
          { status: 404 }
        );
      }

      if (message.includes("ORDER_ITEM_NOT_FOUND")) {
        return NextResponse.json(
          { error: "Order item not found." },
          { status: 404 }
        );
      }

      if (
        message.includes("ORDER_NOT_CANCELLABLE") ||
        message.includes(
          "CANCELLATION_QUANTITY_EXCEEDS_REMAINING"
        )
      ) {
        return NextResponse.json(
          {
            error:
              "This item can no longer be cancelled in the requested quantity.",
          },
          { status: 409 }
        );
      }

      if (message.includes("REQUEST_ID_ALREADY_USED")) {
        return NextResponse.json(
          {
            error:
              "This cancellation request ID has already been used for another request.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "Unable to prepare item cancellation." },
        { status: 500 }
      );
    }

    if (
      !cancellation?.success ||
      !cancellation.cancellation_id
    ) {
      return NextResponse.json(
        { error: "Unable to prepare item cancellation." },
        { status: 500 }
      );
    }

    const cancellationId = String(
      cancellation.cancellation_id
    );

    const refundAmount = Number(
      cancellation.refund_amount
    );

    // Use cancellation_status as the source of truth.
    // COD/unpaid cancellations have status not_required.
    const requiresRefund =
      cancellation.cancellation_status !== "not_required" &&
      refundAmount > 0;

    // No Razorpay refund required.
    if (!requiresRefund) {
      return NextResponse.json({
        success: true,
        cancelled: true,
        refunded: false,
        refundPending: false,
        cancellationId,
        quantity: cancellation.quantity,
        remainingQuantity:
          cancellation.remaining_quantity,
      });
    }

    const paymentId = cancellation.razorpay_payment_id;

    if (
      typeof paymentId !== "string" ||
      !paymentId.trim()
    ) {
      console.error(
        "ITEM CANCELLATION PAYMENT ID MISSING:",
        {
          orderId,
          cancellationId,
        }
      );

      return NextResponse.json(
        {
          success: true,
          cancelled: true,
          refunded: false,
          refundPending: true,
          cancellationId,
          message:
            "Item cancelled. Refund needs attention.",
        },
        { status: 202 }
      );
    }

    // Retrieve an existing refund operation if this request
    // was already processed.
    let operation = await getRefundOperation(
      "order_item_cancellation",
      cancellationId
    );

    if (!operation) {
      // Verify the Razorpay payment before creating a refund.
      const payment = await razorpay.payments.fetch(
        paymentId
      );

      if (
        payment.id !== paymentId ||
        payment.status !== "captured" ||
        Number(payment.amount) < refundAmount
      ) {
        console.error(
          "ITEM REFUND PAYMENT VALIDATION FAILED:",
          {
            orderId,
            cancellationId,
            paymentId,
            paymentStatus: payment.status,
            paymentAmount: payment.amount,
            refundAmount,
          }
        );

        await supabaseAdmin
          .from("order_item_cancellations")
          .update({
            status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", cancellationId);

        return NextResponse.json(
          {
            success: true,
            cancelled: true,
            refunded: false,
            refundPending: false,
            cancellationId,
            error:
              "Payment could not be verified. Refund requires attention.",
          },
          { status: 202 }
        );
      }

      operation = await getOrCreateRefundOperation({
        sourceType: "order_item_cancellation",
        sourceId: cancellationId,
        paymentId,
        amount: refundAmount,
        reason:
          "Ramani customer item cancellation refund.",
        orderId: String(orderId),
        orderItemId: String(orderItemId),
        cancellationId,
      });
    }

    // Validate the existing refund operation.
    if (
      operation.razorpay_payment_id !== paymentId ||
      operation.amount !== refundAmount
    ) {
      console.error(
        "ITEM REFUND OPERATION VALIDATION FAILED:",
        {
          cancellationId,
          operationId: operation.id,
        }
      );

      return NextResponse.json(
        {
          success: true,
          cancelled: true,
          refunded: false,
          refundPending: true,
          cancellationId,
          error: "Refund operation needs attention.",
        },
        { status: 202 }
      );
    }

    // Refund already completed.
    if (operation.status === "processed") {
      await updateCancellation(
        cancellationId,
        "processed",
        operation.id
      );

      return NextResponse.json({
        success: true,
        cancelled: true,
        refunded: true,
        refundPending: false,
        cancellationId,
        quantity: cancellation.quantity,
        remainingQuantity:
          cancellation.remaining_quantity,
      });
    }

    // Refund is already being processed.
    if (
      operation.status === "pending" ||
      operation.status === "processing" ||
      operation.status === "unknown"
    ) {
      await updateCancellation(
        cancellationId,
        operation.status,
        operation.id
      );

      return NextResponse.json({
        success: true,
        cancelled: true,
        refunded: false,
        refundPending: true,
        cancellationId,
        refundStatus: operation.status,
      });
    }

    // Existing refund operation failed.
    if (operation.status === "failed") {
      await updateCancellation(
        cancellationId,
        "failed",
        operation.id
      );

      return NextResponse.json({
        success: true,
        cancelled: true,
        refunded: false,
        refundPending: false,
        cancellationId,
        refundStatus: "failed",
      });
    }

    // Process the refund using the existing refund system.
    const refundResult =
      await processRefundOperation(operation);

    const refundStatus: RefundStatus =
      refundResult.status;

    await updateCancellation(
      cancellationId,
      refundStatus,
      operation.id
    );

    return NextResponse.json({
      success: true,
      cancelled: true,
      refunded: refundStatus === "processed",
      refundPending:
        refundStatus === "pending" ||
        refundStatus === "processing" ||
        refundStatus === "unknown",
      cancellationId,
      quantity: cancellation.quantity,
      remainingQuantity:
        cancellation.remaining_quantity,
      refundStatus,
    });
  } catch (error) {
    console.error(
      "CUSTOMER ITEM CANCELLATION ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to cancel this item.",
      },
      { status: 500 }
    );
  }
}
