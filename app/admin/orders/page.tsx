
import Link from "next/link";

import { getOrders } from "@/lib/orders/get-orders";
import OrderSearch from "@/components/admin/order-search";

type Props = {
  searchParams: Promise<{
    search?: string;
  }>;
};

const emailStatusStyles: Record<string, string> = {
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

export default async function AdminOrdersPage({
  searchParams,
}: Props) {
  const params = await searchParams;
  const orders = await getOrders(params.search);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-4xl font-bold">
          Orders
        </h1>

        <p className="mt-2 text-gray-500">
          Manage customer orders and update their status.
        </p>
      </div>

      <OrderSearch />

      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full min-w-[850px]">
          <thead className="bg-gray-100">
            <tr className="text-left">
              <th className="px-6 py-4">Order</th>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Phone</th>
              <th className="px-6 py-4">Total</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Email Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-12 text-center text-gray-500"
                >
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const emailStatus =
                  order.confirmation_email_status ?? "not_queued";

                return (
                  <tr
                    key={order.id}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 font-semibold">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-[#5B214B] hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>

                    <td className="px-6 py-4">
                      {order.customer_name}
                    </td>

                    <td className="px-6 py-4">
                      {order.phone}
                    </td>

                    <td className="px-6 py-4">
                      ₹{Number(order.total).toLocaleString("en-IN")}
                    </td>

                    <td className="px-6 py-4">
                      {order.order_status}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            emailStatusStyles[emailStatus] ??
                            "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {emailStatusLabels[emailStatus] ??
                            emailStatus}
                        </span>

                        {order.confirmation_email_sent_at && (
                          <span className="text-xs text-gray-500">
                            {new Date(
                              order.confirmation_email_sent_at
                            ).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
