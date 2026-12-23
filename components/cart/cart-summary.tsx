
"use client";

import { useCartStore } from "@/store/cart-store";
import { calculateOrder } from "@/lib/orders/calculate-order";

export default function CartSummary() {
  const items = useCartStore((state) => state.items);

  const { subtotal, shippingCharge, total } = calculateOrder(items);

  return (
    <div className="rounded-2xl border border-[#eadfd9] bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-2xl font-bold">Order Summary</h2>

      <div className="space-y-4">
        <div className="flex justify-between">
          <span>Items</span>
          <span>
            {items.reduce((count, item) => count + item.quantity, 0)}
          </span>
        </div>

        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>₹{subtotal.toLocaleString("en-IN")}</span>
        </div>

        <div className="flex justify-between">
          <span>Shipping</span>
          {shippingCharge === 0 ? (
            <span className="text-green-600">FREE</span>
          ) : (
            <span>₹{shippingCharge.toLocaleString("en-IN")}</span>
          )}
        </div>

        <hr />

        <div className="flex justify-between text-xl font-bold">
          <span>Total</span>
          <span>₹{total.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </div>
  );
}
