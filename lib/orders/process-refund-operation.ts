
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refundPayment } from "@/lib/razorpay-refund";
import type { RefundOperation } from "@/lib/orders/refund-operation";

export async function processRefundOperation(
  operation: RefundOperation
) {
  const { data: token, error: claimError } =
    await supabaseAdmin.rpc("claim_refund_operation", {
      p_operation_id: operation.id,
    });

  if (claimError) {
    console.error("REFUND CLAIM ERROR:", claimError);
    throw new Error("Unable to claim refund operation.");
  }

  if (!token) {
    return { status: "processing" as const };
  }

  try {
    const payload = operation.request_payload;

    if (
      !payload ||
      payload.amount !== operation.amount ||
      payload.amount <= 0 ||
      payload.notes?.reason !== operation.reason ||
      payload.notes?.source_type !== operation.source_type
    ) {
      throw new Error("Refund request payload is invalid.");
    }

    const refund = await refundPayment(
      operation.razorpay_payment_id,
      {
        idempotencyKey: operation.idempotency_key,
        payload,
      }
    );

    const finalStatus:
  | "processed"
  | "pending"
  | "failed"
  | "unknown" =
  refund.status === "processed"
    ? "processed"
    : refund.status === "pending"
      ? "pending"
      : refund.status === "failed"
        ? "failed"
        : "unknown";

    const { data, error } = await supabaseAdmin
      .from("refund_operations")
      .update({
        status: finalStatus,
        razorpay_refund_id: refund.id ?? null,
        razorpay_status: refund.status ?? null,
        last_error: null,
        processing_token: null,
        processing_started_at: null,
        completed_at:
          finalStatus === "processed"
            ? new Date().toISOString()
            : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", operation.id)
      .eq("processing_token", token)
      .eq("status", "processing")
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("REFUND RESULT SAVE ERROR:", error);
      return { status: "unknown" as const };
    }

    return {
      status: finalStatus,
      refundId: refund.id,
    };
  } catch (error) {
    console.error("REFUND PROCESSING ERROR:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown refund error";

    const { error: updateError } = await supabaseAdmin
      .from("refund_operations")
      .update({
        status: "unknown",
        last_error: message,
        processing_token: null,
        processing_started_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", operation.id)
      .eq("processing_token", token)
      .eq("status", "processing");

    if (updateError) {
      console.error("UNKNOWN REFUND SAVE ERROR:", updateError);
    }

    return { status: "unknown" as const };
  }
}
