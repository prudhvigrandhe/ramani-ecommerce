
"use client";

import { useSyncExternalStore } from "react";
import { useCartStore } from "@/store/cart-store";
import { calculateOrder } from "@/lib/orders/calculate-order";

const subscribe = () => () => {};

export default function CheckoutOrderSummary() {
  const items = useCartStore((state) => state.items);

  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const displayedItems = hydrated
    ? items.reduce((total, item) => total + item.quantity, 0)
    : 0;

  const { subtotal, shippingCharge, total } =
    calculateOrder(hydrated ? items : []);

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-2xl font-bold">
        Order Summary
      </h2>

      <div className="space-y-4">
        <div className="flex justify-between">
          <span>Items</span>
          <span>{displayedItems}</span>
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
            <span>₹{shippingCharge}</span>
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
