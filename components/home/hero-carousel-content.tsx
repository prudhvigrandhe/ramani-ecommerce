
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { heroSlides } from "@/lib/data/hero-slides";

export default function HeroCarouselContent() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % heroSlides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const previousSlide = () => {
    setCurrent((prev) =>
      prev === 0 ? heroSlides.length - 1 : prev - 1
    );
  };

  const nextSlide = () => {
    setCurrent((prev) => (prev + 1) % heroSlides.length);
  };

  const slide = heroSlides[current];

  return (
    <>
      <div className="space-y-3 sm:space-y-5 lg:space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#5B214B] sm:text-sm sm:tracking-[0.35em]">
          Ramani Collection
        </p>

        <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-6xl">
          {slide.title}
        </h1>

        <h2 className="text-lg font-medium text-[#5B214B] sm:text-xl lg:text-2xl">
          {slide.subtitle}
        </h2>

        <p className="max-w-xl text-sm leading-6 text-gray-600 sm:text-base sm:leading-7 lg:text-lg lg:leading-8">
          {slide.description}
        </p>

        <Link
          href="/products"
          className="inline-block rounded-lg bg-[#5B214B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#431736] sm:rounded-xl sm:px-8 sm:py-4 sm:text-base"
        >
          {slide.button}
        </Link>
      </div>

      <div className="absolute left-2 top-1/2 flex -translate-y-1/2 items-center sm:left-5">
        <button
          type="button"
          onClick={previousSlide}
          aria-label="Previous slide"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg transition hover:scale-110"
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </div>

      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center sm:right-5">
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next slide"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg transition hover:scale-110"
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </div>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 sm:bottom-6 sm:gap-2">
        {heroSlides.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={`Go to slide ${index + 1}: ${item.title}`}
            aria-current={current === index ? "true" : undefined}
            className="flex h-11 w-11 items-center justify-center rounded-full"
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full transition sm:h-3 sm:w-3 ${
                current === index ? "bg-[#5B214B]" : "bg-gray-400"
              }`}
            />
          </button>
        ))}
      </div>
    </>
  );
}
