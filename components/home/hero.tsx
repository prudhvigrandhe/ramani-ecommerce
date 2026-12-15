
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Hero() {
  return (
    <section className="mx-auto mt-4 max-w-7xl px-3 sm:mt-6 sm:px-4">
      <div className="overflow-hidden rounded-2xl bg-[#f8f1f2] sm:rounded-3xl">
        <div className="grid items-center gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-2 lg:gap-10 lg:px-14 lg:py-12">

          {/* Hero content */}
          <div className="relative z-10 space-y-5 sm:space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#5B214B] sm:text-sm">
              Ramani Collection
            </p>

            <h1 className="max-w-xl font-serif text-4xl font-bold leading-[1.12] text-[#171417] sm:text-5xl lg:text-6xl">
              Everyday,
              <br />
              beautifully you
            </h1>

            <p className="max-w-lg font-serif text-lg text-gray-600 sm:text-xl lg:text-2xl">
              Timeless ethnic styles for every occasion.
            </p>

            <Link
              href="/products"
              className="group inline-flex items-center gap-3 rounded-xl bg-[#5B214B] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#431736] sm:px-9 sm:text-base"
            >
              Explore Collection
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Founder portrait */}
          <div className="relative mx-auto w-full max-w-[420px] lg:max-w-[500px]">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl">
              <Image
                src="/images/ramani-founder-hero.png"
                alt="Ramani founder wearing a purple traditional outfit"
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 40vw"
                className="object-cover object-center"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
