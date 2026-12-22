
type RefundPayload = {
  amount: number;
  notes: {
    reason: string;
    source_type?: string;
    order_id?: string;
    order_item_id?: string;
    cancellation_id?: string;
  };
};

type RefundOptions = {
  idempotencyKey: string;
  payload: RefundPayload;
};

export async function refundPayment(
  paymentId: string,
  options: RefundOptions
) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured.");
  }

  if (
    !paymentId ||
    !options?.idempotencyKey ||
    !Number.isSafeInteger(options.payload?.amount) ||
    options.payload.amount <= 0 ||
    !options.payload.notes?.reason
  ) {
    throw new Error("Invalid Razorpay refund details.");
  }

  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
        "Content-Type": "application/json",
        "X-Refund-Idempotency": options.idempotencyKey,
      },
      body: JSON.stringify(options.payload),
      cache: "no-store",
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      result?.error?.description ??
        `Razorpay refund request failed (${response.status}).`
    );

    Object.assign(error, {
      status: response.status,
      razorpayError: result?.error,
    });

    throw error;
  }

  return result;
}
