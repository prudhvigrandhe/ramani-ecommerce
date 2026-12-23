
"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Menu } from "lucide-react";
import { Suspense, useState, useSyncExternalStore } from "react";

import { useWishlistStore } from "@/store/wishlist-store";
import { useCartStore } from "@/store/cart-store";
import SearchBar from "@/components/ui/search-bar";
import MobileMenu from "./mobile-menu";

const subscribe = () => () => {};

export default function Navbar() {
  const totalItems = useCartStore((state) => state.totalItems());
  const wishlistItems = useWishlistStore((state) => state.totalItems());

  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link
          href="/"
          aria-label="Ramani home"
          className="text-2xl font-bold tracking-wide text-[#5B214B]"
        >
          RAMANI
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 md:flex"
        >
          <Link href="/">Home</Link>
          <Link href="/products?category=Dresses">Dresses</Link>
          <Link href="/products?category=Sarees">Sarees</Link>
          <Link href="/products?category=Kurta Sets">Kurta Sets</Link>
          <Link href="/products?category=Tops">Tops</Link>
          <Link href="/orders">Orders</Link>
        </nav>

        <div className="hidden lg:block">
          <Suspense fallback={null}>
            <SearchBar />
          </Suspense>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/wishlist"
            aria-label={
              mounted && wishlistItems > 0
                ? `Wishlist, ${wishlistItems} items`
                : "Wishlist"
            }
            className="relative"
          >
            <Heart aria-hidden="true" className="h-6 w-6" />

            {mounted && wishlistItems > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#5B214B] text-xs font-bold text-white"
              >
                {wishlistItems}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label={
              mounted && totalItems > 0
                ? `Shopping cart, ${totalItems} items`
                : "Shopping cart"
            }
            className="relative"
          >
            <ShoppingBag aria-hidden="true" className="h-6 w-6" />

            {mounted && totalItems > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#5B214B] text-xs font-bold text-white"
              >
                {totalItems}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="md:hidden"
          >
            <Menu aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
      </div>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
    </header>
  );
}
