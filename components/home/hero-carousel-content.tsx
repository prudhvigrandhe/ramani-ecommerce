
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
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
    <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-12">
      {/* Hero text */}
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

      {/* Founder image and carousel controls */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center lg:max-w-none">
        <div className="relative flex w-full items-center justify-center">
          <div className="relative aspect-[4/5] w-[82%] max-w-[300px] overflow-hidden rounded-xl sm:max-w-sm lg:max-w-[460px]">
            <Image
              src="/images/ramani-founder-hero.png"
              alt="Ramani founder wearing a purple saree"
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 640px) 82vw, (max-width: 1024px) 40vw, 38vw"
              className="object-contain"
            />
          </div>

          {/* Previous button */}
          <button
            type="button"
            onClick={previousSlide}
            aria-label="Previous slide"
            className="absolute left-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg transition hover:scale-110 sm:h-11 sm:w-11"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {/* Next button */}
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
            className="absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg transition hover:scale-110 sm:h-11 sm:w-11"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>

        {/* Carousel indicators */}
        <div className="mt-5 flex items-center justify-center gap-2">
          {heroSlides.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrent(index)}
              aria-label={`Go to slide ${index + 1}: ${item.title}`}
              aria-current={current === index ? "true" : undefined}
              className="flex h-8 w-8 items-center justify-center rounded-full"
            >
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full transition sm:h-3 sm:w-3 ${
                  current === index
                    ? "bg-[#5B214B]"
                    : "bg-gray-400"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
