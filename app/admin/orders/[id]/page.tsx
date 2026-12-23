
import { notFound } from "next/navigation";
import {
  getOrder,
  type OrderItem,
  type OrderItemCancellation,
} from "@/lib/orders/get-order";
import OrderStatusSelect from "@/components/admin/order-status-select";
import RetryRefundButton from "@/components/admin/retry-refund-button";
import CancelOrderItemButton from "@/components/admin/cancel-order-item-button";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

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

export default async function OrderDetailsPage({
  params,
}: Props) {
  const { id } = await params;
  const order = await getOrder(Number(id));

  if (!order) {
    notFound();
  }

  const emailStatus = order.confirmation_email_status ?? "not_queued";

  const statusStyles: Record<string, string> = {
    sent: "bg-green-100 text-green-700",
    sending: "bg-yellow-100 text-yellow-700",
    failed: "bg-red-100 text-red-700",
    not_queued: "bg-gray-100 text-gray-700",
  };

  const emailStatusLabels: Record<string, string> = {
    sent: "Sent",
    sending: "Sending",
    failed: "Failed",
    not_queued: "Not Queued",
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-4xl font-bold">
        {order.order_number}
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Customer Details */}
        <div className="rounded-xl border p-6">
          <h2 className="mb-4 text-xl font-bold">
            Customer Details
          </h2>

          <p><strong>Name:</strong> {order.customer_name}</p>
          <p><strong>Phone:</strong> {order.phone}</p>
          <p><strong>Email:</strong> {order.email || "-"}</p>
        </div>

        {/* Shipping Address */}
        <div className="rounded-xl border p-6">
          <h2 className="mb-4 text-xl font-bold">
            Shipping Address
          </h2>

          <p>{order.address_line1}</p>

          {order.address_line2 && (
            <p>{order.address_line2}</p>
          )}

          <p>{order.city}, {order.state}</p>
          <p>{order.pincode}</p>
        </div>
      </div>

      {/* Ordered Products */}
      <div className="mt-10 rounded-xl border p-6">
        <h2 className="mb-6 text-2xl font-bold">
          Ordered Products
        </h2>

        <div className="space-y-5">
          
        {order.order_items.map((item: OrderItem) => {
  const cancelledQuantity = Number(
    item.cancelled_quantity ?? 0
  );

  const remainingQuantity = Math.max(
    0,
    Number(item.quantity) - cancelledQuantity
  );

  return (
    <div
      key={item.id}
      className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-4">
        <img
          src={item.product_image}
          alt={item.product_name}
          className="h-24 w-24 rounded-lg object-cover"
        />

        <div>
          <h3 className="font-semibold">
            {item.product_name}
          </h3>

          <p>Size: {item.size}</p>
          <p>Ordered: {item.quantity}</p>

          {cancelledQuantity > 0 && (
            <p className="text-sm text-red-600">
              Cancelled: {cancelledQuantity}
            </p>
          )}

          <p className="text-sm text-gray-600">
            Remaining: {remainingQuantity}
          </p>
          {order.cancellations
  ?.filter(
    (cancellation: OrderItemCancellation) =>
      cancellation.order_item_id === item.id
  )
  .map((cancellation: OrderItemCancellation) => (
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
        <p className="mt-1 text-gray-600">
          Refund amount: ₹
          {`₹${(Number(cancellation.refund_amount) / 100).toLocaleString("en-IN")}`}
        </p>
      )}
    </div>
  ))}

          {(order.order_status === "Pending" ||
            order.order_status === "Confirmed") && (
            <CancelOrderItemButton
              orderId={order.id}
              orderItemId={item.id}
              remainingQuantity={remainingQuantity}
            />
          )}
        </div>
      </div>

      <p className="text-lg font-bold">
        ₹{item.subtotal}
      </p>
    </div>
  );
})}

        </div>
      </div>

      {/* Payment Summary */}
      <div className="mt-10 rounded-xl border p-6">
        <h2 className="mb-6 text-2xl font-bold">
          Payment Summary
        </h2>

        <p>Subtotal: ₹{order.subtotal}</p>
        <p>Shipping: ₹{order.shipping}</p>
        <p>Tax: ₹{order.tax}</p>

        <hr className="my-4" />

        <p className="text-2xl font-bold">
          Total: ₹{order.total}
        </p>
      </div>

      {/* Refund Retry */}
      {order.order_status === "Cancelled" &&
        order.payment_status === "Refund Pending" && (
          <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-xl font-bold text-amber-800">
              Refund Pending
            </h2>

            <p className="mt-2 text-sm text-amber-700">
              The customer payment has not yet been confirmed as refunded.
              You can retry the existing refund operation below.
            </p>

            <RetryRefundButton orderId={order.id} />
          </div>
        )}

      {/* Email Confirmation */}
      <div className="mt-10 rounded-xl border p-6">
        <h2 className="mb-6 text-2xl font-bold">
          Email Confirmation
        </h2>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-500">
              Email Status
            </p>

            <span
              className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${
                statusStyles[emailStatus] ??
                "bg-gray-100 text-gray-700"
              }`}
            >
              {emailStatusLabels[emailStatus] ?? emailStatus}
            </span>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Customer Email
            </p>
            <p className="font-medium">
              {order.email || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Email Attempts
            </p>
            <p className="font-medium">
              {order.confirmation_email_attempts ?? 0}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Sent At
            </p>
            <p className="font-medium">
              {order.confirmation_email_sent_at
                ? new Date(
                    order.confirmation_email_sent_at
                  ).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "-"}
            </p>
          </div>

          {order.confirmation_email_error && (
            <div className="rounded-lg bg-red-50 p-4">
              <p className="font-semibold text-red-700">
                Email Error
              </p>
              <p className="mt-1 break-words text-sm text-red-600">
                {order.confirmation_email_error}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Order Status */}
      <div className="mt-10">
        <OrderStatusSelect
          orderId={order.id}
          currentStatus={order.order_status}
        />
      </div>
    </main>
  );
}
