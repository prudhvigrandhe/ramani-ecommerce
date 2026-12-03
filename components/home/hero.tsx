
import Image from "next/image";
import { heroSlides } from "@/lib/data/hero-slides";
import HeroCarouselContent from "./hero-carousel-content";

export default function Hero() {
  const slide = heroSlides[0];

  return (
    <section className="mx-auto mt-4 max-w-7xl px-3 sm:mt-6 sm:px-4">
      <div className="relative overflow-hidden rounded-2xl bg-[#f7f3f7] sm:rounded-3xl">
        <div className="grid items-center gap-4 px-5 py-6 sm:gap-8 sm:px-8 sm:py-10 lg:grid-cols-2 lg:gap-10 lg:px-16 lg:py-12">
          <HeroCarouselContent />

          <div className="relative mx-auto aspect-[4/3] w-full max-w-[260px] sm:max-w-sm lg:aspect-square lg:max-w-md">
            <Image
              src={slide.image}
              alt="Ramani women's fashion collection"
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 640px) 80vw, (max-width: 1024px) 50vw, 40vw"
              className="object-contain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
