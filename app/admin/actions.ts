
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";

const availableSizes = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "Free Size",
];

function getSizeStock(formData: FormData) {
  const sizeStock: Record<string, number> = {};

  for (const size of availableSizes) {
    const value = Number(formData.get(`stock_${size}`));

    if (Number.isFinite(value) && value > 0) {
      sizeStock[size] = Math.floor(value);
    }
  }

  return sizeStock;
}

function isValidImageUrl(value: string) {
  if (!value) return false;

  if (value.startsWith("/")) {
    return value.length > 1;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

function getProductImages(formData: FormData) {
  const image = String(
    formData.get("image") ?? ""
  ).trim();

  if (!isValidImageUrl(image)) {
    throw new Error(
      "A valid main product image is required."
    );
  }

  let images: string[];

  try {
    images = JSON.parse(
      String(formData.get("images") ?? "[]")
    );
  } catch {
    throw new Error("Invalid gallery images.");
  }

  if (!Array.isArray(images)) {
    throw new Error("Invalid gallery images.");
  }

  const validGalleryImages = images.filter(
    (item): item is string =>
      typeof item === "string" &&
      isValidImageUrl(item)
  );

  if (validGalleryImages.length !== images.length) {
    throw new Error(
      "One or more gallery images are invalid."
    );
  }

  return {
    image,
    images: validGalleryImages,
  };
}

function getProductImageThumbnails(
  formData: FormData,
  image: string,
  images: string[]
) {
  const submittedThumbnail = String(
    formData.get("image_thumbnail") ?? ""
  ).trim();

  // Existing products without thumbnails use their original image.
  const imageThumbnail =
    submittedThumbnail || image;

  if (!isValidImageUrl(imageThumbnail)) {
    throw new Error("Invalid main image thumbnail.");
  }

  let imagesThumbnails: string[];

  try {
    imagesThumbnails = JSON.parse(
      String(formData.get("images_thumbnail") ?? "[]")
    );
  } catch {
    throw new Error("Invalid gallery thumbnails.");
  }

  if (!Array.isArray(imagesThumbnails)) {
    throw new Error("Invalid gallery thumbnails.");
  }

  if (
    imagesThumbnails.some(
      (item) =>
        typeof item !== "string" ||
        !isValidImageUrl(item)
    )
  ) {
    throw new Error(
      "One or more thumbnails are invalid."
    );
  }

  // Preserve compatibility with existing products.
  if (imagesThumbnails.length === 0 && images.length > 0) {
    imagesThumbnails = [...images];
  }

  if (imagesThumbnails.length !== images.length) {
    throw new Error(
      "Gallery images and thumbnails do not match."
    );
  }

  return {
    imageThumbnail,
    imagesThumbnails,
  };
}

export async function addProduct(formData: FormData) {
  await requireAdmin();

  const name = String(
    formData.get("name") ?? ""
  ).trim();

  const price = Number(formData.get("price"));

  const originalPrice = Number(
    formData.get("originalPrice")
  );


  const description = String(
    formData.get("description") ?? ""
  );

  const instagramReelUrl = String(
    formData.get("instagram_reel_url") ?? ""
  ).trim();

  const categoryId = Number(
    formData.get("category")
  );

  const { image, images } = getProductImages(formData);

  const {
    imageThumbnail,
    imagesThumbnails,
  } = getProductImageThumbnails(
    formData,
    image,
    images
  );

  const selectedSizes = formData.getAll(
    "available_sizes"
  ) as string[];

  const sizeStock = getSizeStock(formData);

  const fabric = String(
    formData.get("fabric") ?? ""
  );

  const fit = String(
    formData.get("fit") ?? ""
  );

  const occasion = String(
    formData.get("occasion") ?? ""
  );

  const sleeve = String(
    formData.get("sleeve") ?? ""
  );

  const washCare = String(
    formData.get("wash_care") ?? ""
  );

  const color = String(
    formData.get("color") ?? ""
  );

  const pattern = String(
    formData.get("pattern") ?? ""
  );

  const sku = String(
    formData.get("sku") ?? ""
  );

  const isTrending =
    formData.get("is_trending") === "on";

  const isBestSeller =
    formData.get("is_best_seller") === "on";

  const isNewArrival =
    formData.get("is_new_arrival") === "on";

  const { error } = await supabaseAdmin
    .from("products")
    .insert({
      name,
      price,
      original_price: originalPrice,
      rating: 0,

      image,
      images,

      image_thumbnail: imageThumbnail,
      images_thumbnail: imagesThumbnails,

      description,
      instagram_reel_url: instagramReelUrl || null,

      stock: Object.keys(sizeStock).length > 0,

      category_id: categoryId,
      available_sizes: selectedSizes,
      size_stock: sizeStock,

      fabric,
      fit,
      occasion,
      sleeve,
      wash_care: washCare,
      color,
      pattern,
      sku,

      is_trending: isTrending,
      is_best_seller: isBestSeller,
      is_new_arrival: isNewArrival,

      is_published: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");

  redirect("/admin");
}

export async function deleteProduct(id: number) {
  await requireAdmin();

  const { error } = await supabaseAdmin
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
}

export async function updateProduct(
  id: number,
  formData: FormData
) {
  await requireAdmin();

  const name = String(
    formData.get("name") ?? ""
  ).trim();

  const price = Number(formData.get("price"));

  const originalPrice = Number(
    formData.get("originalPrice")
  );


  const description = String(
    formData.get("description") ?? ""
  );

  const instagramReelUrl = String(
    formData.get("instagram_reel_url") ?? ""
  ).trim();

  const categoryId = Number(
    formData.get("category")
  );

  const { image, images } = getProductImages(formData);

  const {
    imageThumbnail,
    imagesThumbnails,
  } = getProductImageThumbnails(
    formData,
    image,
    images
  );

  const selectedSizes = formData.getAll(
    "available_sizes"
  ) as string[];

  const sizeStock = getSizeStock(formData);

  const fabric = String(
    formData.get("fabric") ?? ""
  );

  const fit = String(
    formData.get("fit") ?? ""
  );

  const occasion = String(
    formData.get("occasion") ?? ""
  );

  const sleeve = String(
    formData.get("sleeve") ?? ""
  );

  const washCare = String(
    formData.get("wash_care") ?? ""
  );

  const color = String(
    formData.get("color") ?? ""
  );

  const pattern = String(
    formData.get("pattern") ?? ""
  );

  const sku = String(
    formData.get("sku") ?? ""
  );

  const isTrending =
    formData.get("is_trending") === "on";

  const isBestSeller =
    formData.get("is_best_seller") === "on";

  const isNewArrival =
    formData.get("is_new_arrival") === "on";

  const { error } = await supabaseAdmin
    .from("products")
    .update({
      name,
      price,
      original_price: originalPrice,
      description,
      instagram_reel_url: instagramReelUrl || null,
      category_id: categoryId,

      image,
      images,

      image_thumbnail: imageThumbnail,
      images_thumbnail: imagesThumbnails,

      available_sizes: selectedSizes,
      size_stock: sizeStock,

      stock: Object.keys(sizeStock).length > 0,

      fabric,
      fit,
      occasion,
      sleeve,
      wash_care: washCare,
      color,
      pattern,
      sku,

      is_trending: isTrending,
      is_best_seller: isBestSeller,
      is_new_arrival: isNewArrival,
    })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath(`/products/${id}`);

  redirect("/admin");
}

export async function publishProduct(id: number) {
  await requireAdmin();

  const { error } = await supabaseAdmin
    .from("products")
    .update({
      is_published: true,
    })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath(`/products/${id}`);

  redirect("/admin");
}

export async function uploadProductImage(file: File) {
  await requireAdmin();

  if (!(file instanceof File)) {
    throw new Error("Invalid image file.");
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are allowed.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be smaller than 5 MB.");
  }

  const extension = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase()
    : "";

  const allowedExtensions = [
    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif",
  ];

  if (
    !extension ||
    !allowedExtensions.includes(extension)
  ) {
    throw new Error(
      "Only JPG, JPEG, PNG, WEBP, and GIF images are allowed."
    );
  }

  const fileName = `${crypto.randomUUID()}.${extension}`;

  const arrayBuffer = await file.arrayBuffer();

  const { error } = await supabaseAdmin.storage
    .from("products")
    .upload(fileName, arrayBuffer, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw new Error(
      `Image upload failed: ${error.message}`
    );
  }

  const { data } = supabaseAdmin.storage
    .from("products")
    .getPublicUrl(fileName);

  return {
    fileName,
    publicUrl: data.publicUrl,
  };
}

export async function deleteProductImage(
  publicUrl: string
) {
  await requireAdmin();

  let url: URL;

  try {
    url = new URL(publicUrl);
  } catch {
    throw new Error("Invalid image URL.");
  }

  const expectedPrefix =
    "/storage/v1/object/public/products/";

  if (!url.pathname.startsWith(expectedPrefix)) {
    throw new Error("Invalid product image path.");
  }

  const fileName = decodeURIComponent(
    url.pathname.slice(expectedPrefix.length)
  );

  if (!fileName) {
    throw new Error("Invalid product image path.");
  }

  const { error } = await supabaseAdmin.storage
    .from("products")
    .remove([fileName]);

  if (error) {
    throw new Error(
      `Image deletion failed: ${error.message}`
    );
  }
}
