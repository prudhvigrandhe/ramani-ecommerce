
import Image from "next/image";
import Link from "next/link";

const categories = [
  {
    title: "Dresses",
    image: "/images/categories/tops.png",
    zoom: true,
  },
  {
    title: "Sarees",
    image: "/images/categories/Saree.jpeg",
    zoom: false,
  },
  {
    title: "Kurta Sets",
    image: "/images/categories/Dress.jpeg",
    zoom: false,
  },
  {
    title: "Tops",
    image: "/images/categories/Kurta.PNG",
    zoom: true,
  },
];

export default function CategoryGrid() {
  return (
    <section className="mx-auto max-w-[1600px] rounded-[2rem] bg-[#F7EFEB] px-3 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="mb-8 text-center sm:mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#5B214B] sm:text-sm sm:tracking-[0.3em]">
          Shop By Category
        </p>

        <h2 className="mt-2 text-3xl font-bold text-[#211827] sm:mt-3 sm:text-4xl">
          Find Your Style
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4 xl:gap-8">
        {categories.map((category) => (
          <Link
            key={category.title}
            href={`/products?category=${encodeURIComponent(category.title)}`}
            className="group"
          >
            <div className="overflow-hidden rounded-2xl border border-[#EAE0DB] bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl sm:rounded-3xl">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src={category.image}
                  alt={category.title}
                  fill
                  sizes="(max-width:640px)50vw,(max-width:1024px)50vw,25vw"
                  className={`object-cover object-center transition-transform duration-500 ${
                    category.zoom
                      ? "scale-[1.25] group-hover:scale-[1.3]"
                      : "group-hover:scale-105"
                  }`}
                />
              </div>

              <div className="bg-white py-3 text-center sm:py-5">
                <h3 className="text-base font-semibold text-[#211827] transition-colors group-hover:text-[#5B214B] sm:text-xl">
                  {category.title}
                </h3>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
