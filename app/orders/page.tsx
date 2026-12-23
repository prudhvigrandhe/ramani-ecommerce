
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import OrderStatusTimeline from "@/components/orders/order-status-timeline";
import CancelOrderButton from "@/components/orders/cancel-order-button";

type OrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  price: number;
  quantity: number;
  cancelled_quantity: number;
  size: string;
  subtotal: number;
};

type OrderCancellation = {
  id: string;
  order_item_id: number;
  quantity: number;
  refund_amount: number;
  status: string;
};

type Order = {
  id: number;
  created_at: string;
  customer_name: string;
  phone: string;
  email: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  order_number: string;
  items: OrderItem[];
  accessToken: string;
  cancellations: OrderCancellation[];
};

const ORDER_TOKENS_KEY = "ramani-order-tokens";

function formatPrice(value: number) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function getRefundStatusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "Refund Initiated",
    processing: "Refund Processing",
    unknown: "Refund Processing",
    refunded: "Refunded",
    failed: "Refund Failed",
    not_required: "No Refund Required",
  };

  return labels[status] ?? status;
}

function getRefundStatusStyle(status: string) {
  if (status === "refunded") {
    return "bg-green-100 text-green-700";
  }

  if (status === "failed") {
    return "bg-red-100 text-red-700";
  }

  if (status === "not_required") {
    return "bg-gray-100 text-gray-600";
  }

  return "bg-amber-100 text-amber-700";
}

function ItemCancellationButton({
  orderId,
  orderItemId,
  token,
  remainingQuantity,
  onCancelled,
}: {
  orderId: number;
  orderItemId: number;
  token: string;
  remainingQuantity: number;
  onCancelled: () => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Keep the same request ID if the request needs to be retried.
  const [requestId, setRequestId] = useState<string | null>(null);

  async function handleCancellation() {
    if (loading || remainingQuantity <= 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel ${quantity} unit(s) of this item?`
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    const currentRequestId =
      requestId ?? crypto.randomUUID();

    setRequestId(currentRequestId);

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
          token,
          requestId: currentRequestId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to cancel this item."
        );
      }

      setRequestId(null);

      if (data.refunded) {
        setMessage(
          "Item cancelled and refund processed successfully."
        );
      } else if (data.refundPending) {
        setMessage(
          "Item cancelled. Your refund is being processed."
        );
      } else {
        setMessage("Item cancelled successfully.");
      }

      // Reload order details and remaining quantities.
      onCancelled();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel this item. Please try again."
      );

      // Keep requestId so a retry uses the same ID.
    } finally {
      setLoading(false);
    }
  }

  if (remainingQuantity <= 0) {
    return (
      <span className="inline-flex rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-500">
        All units cancelled
      </span>
    );
  }

  return (
    <div className="mt-4 flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={`cancel-quantity-${orderItemId}`}
          className="text-sm text-gray-600"
        >
          Cancel quantity:
        </label>

        <select
          id={`cancel-quantity-${orderItemId}`}
          value={quantity}
          onChange={(event) =>
            setQuantity(Number(event.target.value))
          }
          disabled={loading}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#5B214B]"
        >
          {Array.from(
            { length: remainingQuantity },
            (_, index) => index + 1
          ).map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleCancellation}
          disabled={loading}
          className="rounded-lg border border-red-500 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Cancelling..." : "Cancel Item"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p className="text-sm font-medium text-green-700">
          {message}
        </p>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const storedTokens = localStorage.getItem(
          ORDER_TOKENS_KEY
        );

        if (!storedTokens) {
          setLoading(false);
          return;
        }

        const parsedTokens = JSON.parse(storedTokens);

        if (
          !Array.isArray(parsedTokens) ||
          parsedTokens.length === 0
        ) {
          setLoading(false);
          return;
        }

        const validTokens = parsedTokens.filter(
          (token): token is string =>
            typeof token === "string"
        );

        const responses = await Promise.all(
          validTokens.map(async (token) => {
            try {
              const response = await fetch(
                `/api/orders/lookup?token=${encodeURIComponent(token)}`
              );

              if (!response.ok) return null;

              const data = await response.json();

              if (!data.success || !data.order) {
                return null;
              }

              return {
                ...data.order,
                accessToken: token,
                items: (data.order.items ?? []).map(
                  (item: OrderItem) => ({
                    ...item,
                    cancelled_quantity:
                      Number(item.cancelled_quantity ?? 0),
                  })
                ),
              } as Order;
            } catch {
              return null;
            }
          })
        );

        const loadedOrders = responses
          .filter(
            (order): order is Order => order !== null
          )
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );

        setOrders(loadedOrders);
      } catch (error) {
        console.error("Failed to load orders:", error);
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
            Ramani
          </p>

          <h1 className="mt-3 text-4xl font-bold">
            My Orders
          </h1>
        </div>

        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#5B214B]" />

          <p className="mt-4 text-gray-500">
            Loading your orders...
          </p>
        </div>
      </main>
    );
  }

  if (orders.length === 0) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
            Ramani
          </p>

          <h1 className="mt-3 text-4xl font-bold">
            My Orders
          </h1>

          <p className="mt-2 text-gray-500">
            View your recent orders and payment details.
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <div className="text-5xl">📦</div>

          <h2 className="mt-5 text-2xl font-semibold">
            No orders found
          </h2>

          <p className="mx-auto mt-3 max-w-md text-gray-500">
            Once you place an order with Ramani, your order
            details will appear here.
          </p>

          <Link
            href="/products"
            className="mt-8 inline-block rounded-xl bg-[#5B214B] px-8 py-4 font-semibold text-white transition hover:bg-[#431736]"
          >
            Start Shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#5B214B]">
          Ramani
        </p>

        <h1 className="mt-3 text-4xl font-bold">
          My Orders
        </h1>

        <p className="mt-2 text-gray-500">
          View your recent orders and payment details.
        </p>
      </div>

      <div className="space-y-8">
        {orders.map((order) => (
          <div
            key={order.id}
            className="overflow-hidden rounded-2xl border bg-white shadow-sm"
          >
            {/* Order Header */}
            <div className="flex flex-col gap-4 border-b bg-gray-50 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Order Number
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#5B214B]">
                  {order.order_number}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {new Date(
                    order.created_at
                  ).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
                  Payment {order.payment_status}
                </span>

                <span className="rounded-full bg-yellow-100 px-4 py-2 text-sm font-semibold text-yellow-700">
                  {order.order_status}
                </span>
              </div>
            </div>

            {/* Products */}
            <div className="divide-y">
              {order.items.map((item) => {
                const cancelledQuantity =
                  Number(item.cancelled_quantity ?? 0);

                const remainingQuantity = Math.max(
                  0,
                  item.quantity - cancelledQuantity
                );

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 p-6 sm:flex-row"
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="font-semibold">
                          {item.product_name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          Size: {item.size}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          Ordered quantity: {item.quantity}
                        </p>

                        {cancelledQuantity > 0 && (
                          <p className="mt-1 text-sm font-medium text-red-600">
                            Cancelled quantity: {cancelledQuantity}
                          </p>
                        )}

<p className="mt-1 text-sm text-gray-600">
  Remaining quantity: {remainingQuantity}
</p>
{order.cancellations
  ?.filter(
    (cancellation) =>
      cancellation.order_item_id === item.id
  )
  .map((cancellation) => (
    <div
      key={cancellation.id}
      className="mt-2 text-sm"
    >
      <span
        className={`inline-block rounded-full px-3 py-1 font-medium ${getRefundStatusStyle(
          cancellation.status
        )}`}
      >
        {getRefundStatusLabel(cancellation.status)}
      </span>

      {cancellation.status !== "not_required" && (
        <p className="mt-1 text-gray-500">
          Refund amount:{" "}
          {formatPrice(
            Number(cancellation.refund_amount) / 100
          )}
        </p>
      )}
    </div>
  ))}
                      </div>

                      <p className="mt-3 font-semibold text-[#5B214B]">
                        {formatPrice(item.subtotal)}
                      </p>

                      {(order.order_status === "Pending" ||
                        order.order_status === "Confirmed") && (
                        <ItemCancellationButton
                          orderId={order.id}
                          orderItemId={item.id}
                          token={order.accessToken}
                          remainingQuantity={remainingQuantity}
                          onCancelled={() => {
                            window.location.reload();
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Status Timeline */}
            <div className="border-t p-6">
              <OrderStatusTimeline
                status={order.order_status}
              />
            </div>

            {/* Order Details */}
            <div className="grid gap-8 border-t p-6 md:grid-cols-2">
              <div>
                <h3 className="text-lg font-semibold">
                  Delivery Address
                </h3>

                <div className="mt-3 text-sm leading-6 text-gray-600">
                  <p>{order.customer_name}</p>
                  <p>{order.address_line1}</p>

                  {order.address_line2 && (
                    <p>{order.address_line2}</p>
                  )}

                  <p>
                    {order.city}, {order.state} -{" "}
                    {order.pincode}
                  </p>

                  <p className="mt-2">
                    Phone: {order.phone}
                  </p>

                  {order.email && (
                    <p>Email: {order.email}</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold">
                  Payment Summary
                </h3>

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">
                      Subtotal
                    </span>

                    <span>
                      {formatPrice(order.subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">
                      Shipping
                    </span>

                    <span>
                      {Number(order.shipping) === 0
                        ? "FREE"
                        : formatPrice(order.shipping)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">
                      Tax
                    </span>

                    <span>
                      {formatPrice(order.tax)}
                    </span>
                  </div>

                  <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold">
                  <span>
  {order.payment_status === "Refunded"
    ? "Refunded"
    : order.payment_status === "Paid"
      ? "Total Paid"
      : "Order Total"}
</span>

                    <span className="text-[#5B214B]">
                      {formatPrice(order.total)}
                    </span>
                  </div>

                  <p className="pt-2 text-sm text-gray-500">
                    Payment Method: {order.payment_method}
                  </p>
                </div>
              </div>
            </div>

            {/* Full Order Cancellation */}
            <CancelOrderButton
              orderId={order.id}
              token={order.accessToken}
              orderStatus={order.order_status}
              onCancelled={() => {
                window.location.reload();
              }}
            />
          </div>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/products"
          className="inline-block rounded-xl border border-[#5B214B] px-8 py-3 font-semibold text-[#5B214B] transition hover:bg-[#5B214B]/5"
        >
          Continue Shopping
        </Link>
      </div>
    </main>
  );
}
