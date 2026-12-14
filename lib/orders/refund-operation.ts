
import { supabaseAdmin } from "@/lib/supabase-admin";

export type RefundSourceType =
  | "order_cancellation"
  | "stock_unavailable";

export type RefundOperation = {
  id: string;
  source_type: RefundSourceType;
  source_id: string;
  razorpay_payment_id: string;
  amount: number;
  currency: string;
  reason: string;
  idempotency_key: string;
  status: string;
  razorpay_refund_id: string | null;
  attempts: number;
  last_error: string | null;
  request_payload: {
    amount: number;
    notes: {
      reason: string;
    };
  } | null;
};

type CreateRefundOperationInput = {
  sourceType: RefundSourceType;
  sourceId: string;
  paymentId: string;
  amount: number;
  reason: string;
};

export async function getOrCreateRefundOperation(
  input: CreateRefundOperationInput
): Promise<RefundOperation> {
  const {
    sourceType,
    sourceId,
    paymentId,
    amount,
    reason,
  } = input;

  if (!sourceId || !paymentId || !reason) {
    throw new Error("Missing refund operation details.");
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Invalid refund amount in paise.");
  }

  const requestPayload = {
    amount,
    notes: {
      reason,
    },
  };

  // Try to create the operation.
  // The database unique constraint prevents duplicate operations
  // for the same source type and source ID.
  const { data: inserted, error: insertError } =
    await supabaseAdmin
      .from("refund_operations")
      .insert({
        source_type: sourceType,
        source_id: sourceId,
        razorpay_payment_id: paymentId,
        amount,
        currency: "INR",
        reason,
        request_payload: requestPayload,
      })
      .select("*")
      .single();

  let operation = inserted as RefundOperation | null;

  // If another request already created this operation,
  // retrieve the existing record instead of creating a new key.
  if (insertError) {
    if (insertError.code !== "23505") {
      console.error("REFUND OPERATION CREATE ERROR:", insertError);
      throw new Error("Unable to create refund operation.");
    }

    const { data: existing, error: fetchError } =
      await supabaseAdmin
        .from("refund_operations")
        .select("*")
        .eq("source_type", sourceType)
        .eq("source_id", sourceId)
        .maybeSingle();

    if (fetchError || !existing) {
      console.error("REFUND OPERATION FETCH ERROR:", fetchError);
      throw new Error("Unable to retrieve existing refund operation.");
    }

    operation = existing as RefundOperation;
  }

  if (!operation) {
    throw new Error("Refund operation could not be created or retrieved.");
  }

  // Never allow an existing operation to silently change its
  // payment ID, amount, currency or request payload.
  const samePayload =
    operation.razorpay_payment_id === paymentId &&
    operation.amount === amount &&
    operation.currency === "INR" &&
    operation.reason === reason &&
    operation.request_payload?.amount === amount &&
operation.request_payload?.notes?.reason === reason;

  if (!samePayload) {
    console.error("REFUND OPERATION PAYLOAD MISMATCH:", {
      operationId: operation.id,
      sourceType,
      sourceId,
    });

    throw new Error(
      "Existing refund operation does not match the requested refund details. Manual review is required."
    );
  }

  return operation;
}

export async function getRefundOperation(
    sourceType: RefundSourceType,
    sourceId: string
  ): Promise<RefundOperation | null> {
    const { data, error } = await supabaseAdmin
      .from("refund_operations")
      .select("*")
      .eq("source_type", sourceType)
      .eq("source_id", sourceId)
      .maybeSingle();
  
    if (error) {
      console.error("REFUND OPERATION LOOKUP ERROR:", error);
      throw new Error("Unable to retrieve refund operation.");
    }
  
    return data as RefundOperation | null;
  }
  