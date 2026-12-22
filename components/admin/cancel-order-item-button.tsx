
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  orderId: number;
  orderItemId: number;
  remainingQuantity: number;
};

export default function CancelOrderItemButton({
  orderId,
  orderItemId,
  remainingQuantity,
}: Props) {
  const router = useRouter();

  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleCancel() {
    if (loading || remainingQuantity <= 0) return;

    const confirmed = window.confirm(
      `Cancel ${quantity} unit(s) of this item?\n\nInventory will be restored and an applicable refund will be initiated.`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const requestId = crypto.randomUUID();

    try {
      const response = await fetch("/api/orders/cancel-item", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          orderItemId,
          quantity,
          requestId,
          admin: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to cancel this item."
        );
      }

      setMessage(
        data.refunded
          ? "Item cancelled. Refund processed."
          : data.refundPending
            ? "Item cancelled. Refund is pending."
            : "Item cancelled successfully."
      );

      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to cancel this item."
      );
    } finally {
      setLoading(false);
    }
  }

  if (remainingQuantity <= 0) {
    return (
      <span className="text-sm font-medium text-gray-500">
        Fully cancelled
      </span>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <select
        value={quantity}
        onChange={(event) =>
          setQuantity(Number(event.target.value))
        }
        disabled={loading}
        className="rounded-lg border px-3 py-2 text-sm"
      >
        {Array.from(
          { length: remainingQuantity },
          (_, index) => index + 1
        ).map((value) => (
          <option key={value} value={value}>
            Cancel {value}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleCancel}
        disabled={loading}
        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {loading ? "Cancelling..." : "Cancel Item"}
      </button>

      {message && (
        <p className="w-full text-sm text-gray-600">
          {message}
        </p>
      )}
    </div>
  );
}
