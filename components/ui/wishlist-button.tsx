
"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";

import { Product } from "@/lib/types";
import { useWishlistStore } from "@/store/wishlist-store";

type Props = {
  product: Product;
  className?: string;
};

const subscribe = () => () => {};

export default function WishlistButton({
  product,
  className = "",
}: Props) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  );

  const isWishlisted = useWishlistStore((state) =>
    state.isWishlisted(product.id)
  );

  const accessibleLabel = mounted
    ? isWishlisted
      ? `Remove ${product.name} from wishlist`
      : `Add ${product.name} to wishlist`
    : `Wishlist ${product.name}`;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();

        if (mounted) {
          toggleWishlist(product);
        }
      }}
      aria-label={accessibleLabel}
      aria-pressed={mounted ? isWishlisted : false}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-110 ${className}`}
    >
      <Heart
        aria-hidden="true"
        className={`h-5 w-5 transition ${
          mounted && isWishlisted
            ? "fill-red-500 text-red-500"
            : "text-gray-600"
        }`}
      />
    </button>
  );
}
