
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { retryOrderRefund } from "@/app/admin/orders/actions";

type Props = {
  orderId: number;
};

export default function RetryRefundButton({ orderId }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleRetry() {
    const confirmed = window.confirm(
      "Retry the refund for this order?\n\nThe existing refund operation and idempotency key will be reused."
    );

    if (!confirmed) return;

    setMessage("");

    startTransition(async () => {
      try {
        const result = await retryOrderRefund(orderId);

        if (result.status === "processed") {
          setMessage("Refund successfully processed.");
        } else if (result.status === "pending") {
          setMessage("Refund is pending with Razorpay.");
        } else if (result.status === "processing") {
          setMessage("Refund is already being processed.");
        } else {
          setMessage("Refund outcome is uncertain. Please check the refund record before retrying.");
        }

        router.refresh();
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to retry refund."
        );
      }
    });
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleRetry}
        disabled={isPending}
        className="rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Processing..." : "Retry Refund"}
      </button>

      {message && (
        <p className="mt-3 text-sm font-medium text-gray-700">
          {message}
        </p>
      )}
    </div>
  );
}
