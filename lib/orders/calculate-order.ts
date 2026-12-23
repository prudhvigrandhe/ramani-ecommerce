
import { CartItem } from "@/store/cart-store";

const FREE_SHIPPING_THRESHOLD = 1999;
const SHIPPING_CHARGE = 100;

export function calculateOrder(cartItems: CartItem[]) {
  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const shippingCharge =
    subtotal < FREE_SHIPPING_THRESHOLD
      ? SHIPPING_CHARGE
      : 0;

  const total = subtotal + shippingCharge;

  return {
    subtotal,
    shippingCharge,
    total,
  };
}
