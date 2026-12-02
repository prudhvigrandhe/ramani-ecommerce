
"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2, Minus, Plus } from "lucide-react";

import {
  CartItem,
  useCartStore,
} from "@/store/cart-store";

type Props = {
  item: CartItem;
};

export default function CartItemCard({ item }: Props) {
  const increaseQuantity = useCartStore(
    (state) => state.increaseQuantity
  );

  const decreaseQuantity = useCartStore(
    (state) => state.decreaseQuantity
  );

  const removeFromCart = useCartStore(
    (state) => state.removeFromCart
  );

  const availableStock = Number(
    item.sizeStock?.[item.size] ?? 0
  );

  const isAtMaxStock = item.quantity >= availableStock;

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:gap-6 sm:p-5">

      {/* Product information */}
      <div className="flex min-w-0 gap-4 sm:gap-6">
        <Link
          href={`/products/${item.id}`}
          className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl sm:h-36 sm:w-28"
        >
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 96px, 112px"
            className="object-contain transition-transform hover:scale-105"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <Link
            href={`/products/${item.id}`}
            className="inline-block"
          >
            <h3 className="break-words text-base font-semibold transition hover:text-[#5B214B] sm:text-xl">
              {item.name}
            </h3>
          </Link>

          <p className="mt-1 text-sm text-gray-500">
            Size: {item.size}
          </p>

          <p className="mt-2 text-xl font-bold sm:text-2xl">
            ₹{item.price}
          </p>
        </div>
      </div>

      {/* Quantity and Remove controls */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t pt-4 sm:mt-auto sm:border-0 sm:pt-0">

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() =>
              decreaseQuantity(item.id, item.size)
            }
            disabled={item.quantity <= 1}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[#5B214B] transition hover:bg-[#5B214B]/10 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>

          <span className="min-w-[76px] rounded-full bg-[#5B214B]/10 px-3 py-2 text-center text-xs font-medium text-[#5B214B] sm:text-sm">
            {item.quantity}{" "}
            {item.quantity === 1 ? "Piece" : "Pieces"}
          </span>

          <button
            onClick={() =>
              increaseQuantity(item.id, item.size)
            }
            disabled={isAtMaxStock}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[#5B214B] transition hover:bg-[#5B214B]/10 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Increase quantity"
            title={
              isAtMaxStock
                ? `Only ${availableStock} ${
                    availableStock === 1 ? "piece" : "pieces"
                  } available`
                : "Increase quantity"
            }
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() =>
            removeFromCart(item.id, item.size)
          }
          className="flex shrink-0 items-center gap-2 text-sm text-red-500 transition hover:text-red-700"
        >
          <Trash2 className="h-5 w-5" />
          Remove
        </button>
      </div>
    </div>
  );
}
