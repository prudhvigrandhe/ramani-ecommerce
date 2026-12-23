
"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Product } from "@/lib/types";

type Props = {
  product: Product;
};

export default function ProductGallery({ product }: Props) {
  const allImages = useMemo(() => {
    const list = [
      product.image,
      ...(product.images ?? []),
    ];

    return [...new Set(list.filter(Boolean))];
  }, [product.image, product.images]);

  const [selection, setSelection] = useState<{
    productId: Product["id"];
    image: string | undefined;
  }>({
    productId: product.id,
    image: allImages[0],
  });

  const selectedImage =
    selection.productId === product.id
      ? selection.image
      : allImages[0];

  const getThumbnail = (image: string) => {
    if (image === product.image) {
      return product.imageThumbnail || image;
    }

    const imageIndex = (product.images ?? []).indexOf(image);

    if (imageIndex >= 0) {
      return product.imagesThumbnail?.[imageIndex] || image;
    }

    return image;
  };

  return (
    <div className="space-y-5">
      {/* Main Image */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[#EAE0DB] bg-white shadow-sm">
        {selectedImage && (
          <Image
            key={selectedImage}
            src={selectedImage}
            alt={product.name}
            unoptimized
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain"
          />
        )}
      </div>

      {/* Thumbnails */}
      {allImages.length > 1 && (
        <div className="grid grid-cols-4 gap-3 sm:gap-4">
          {allImages.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() =>
                setSelection({
                  productId: product.id,
                  image,
                })
              }
              aria-label={`View product image ${index + 1}`}
              aria-pressed={selectedImage === image}
              className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all duration-200 ${
                selectedImage === image
                  ? "border-[#5B214B] ring-2 ring-[#5B214B]/20"
                  : "border-gray-200 hover:border-[#5B214B]"
              }`}
            >
              <Image
                src={getThumbnail(image)}
                alt={`${product.name} ${index + 1}`}
                unoptimized
                fill
                sizes="150px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
