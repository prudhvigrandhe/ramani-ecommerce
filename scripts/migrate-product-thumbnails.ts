
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const BUCKET = "products";
const TABLE = "products";
const BATCH_SIZE = 5;
const THUMBNAIL_WIDTH = 400;
const THUMBNAIL_QUALITY = 75;

const APPLY = process.argv.includes("--apply");

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    "Missing Supabase environment variables. Check .env.local."
  );
}

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

type ProductRow = {
  id: number;
  image: string | null;
  images: string[] | null;
  image_thumbnail: string | null;
  images_thumbnail: string[] | null;
};

const stats = {
  productsScanned: 0,
  productsUpdated: 0,
  thumbnailsGenerated: 0,
  thumbnailsWouldGenerate: 0,
  imagesSkipped: 0,
  failedProducts: 0,
};

function getStoragePath(url: string): string {
    const parsedUrl = new URL(url);
    const configuredUrl = new URL(SUPABASE_URL!);
  
    if (
      parsedUrl.origin !== configuredUrl.origin ||
      parsedUrl.protocol !== configuredUrl.protocol
    ) {
      throw new Error("Image URL does not belong to this Supabase project.");
    }
  
    const marker = `/storage/v1/object/public/${BUCKET}/`;
  
    if (!parsedUrl.pathname.includes(marker)) {
      throw new Error(`Image URL is not in the ${BUCKET} bucket.`);
    }
  
    const path = decodeURIComponent(
      parsedUrl.pathname.split(marker)[1]
    );
  
    if (!path || path.split("/").some((part) => part === "..")) {
      throw new Error("Invalid Storage image path.");
    }
  
    return path;
  }

function makeThumbnailPath(originalPath: string): string {
  const lastSlash = originalPath.lastIndexOf("/");
  const directory =
    lastSlash >= 0 ? originalPath.slice(0, lastSlash + 1) : "";
  const filename =
    lastSlash >= 0 ? originalPath.slice(lastSlash + 1) : originalPath;

  const baseName = filename.replace(/\.[^.]+$/, "");

  return `${directory}${baseName}-thumb-${randomUUID()}.webp`;
}

async function createThumbnail(
  imageUrl: string,
  productId: number
): Promise<{ url: string; uploadedPath?: string }> {
    const originalPath = getStoragePath(imageUrl);
  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error(
      `Image download failed (${response.status}).`
    );
  }

  const input = Buffer.from(await response.arrayBuffer());

  const metadata = await sharp(input, {
    animated: true,
  }).metadata();

  // Preserve GIF animation by reusing the original image.
  if (metadata.format === "gif") {
    console.log(
      `Product ${productId}: GIF detected, preserving original animation.`
    );

    stats.imagesSkipped++;
    return { url: imageUrl };
  }

  const output = await sharp(input)
    .rotate()
    .resize({
      width: THUMBNAIL_WIDTH,
      height: THUMBNAIL_WIDTH,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: THUMBNAIL_QUALITY })
    .toBuffer();

  
  const thumbnailPath = makeThumbnailPath(originalPath);

  if (!APPLY) {
    stats.thumbnailsWouldGenerate++;
    return { url: "[dry-run: no upload]" };
  }

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(thumbnailPath, output, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(thumbnailPath);

  stats.thumbnailsGenerated++;

  return {
    url: data.publicUrl,
    uploadedPath: thumbnailPath,
  };
}

async function processProduct(product: ProductRow) {
  const originalImages = [
    product.image,
    ...(product.images ?? []),
  ];

  if (!product.image) {
    console.log(
      `Product ${product.id}: missing main image, skipped.`
    );
    return;
  }

  const existingThumbnails = [
    product.image_thumbnail,
    ...(product.images_thumbnail ?? []),
  ];

  const newThumbnails: string[] = [];
  const uploadedPaths: string[] = [];
  let hasMissingThumbnail = false;

  try {
    for (let index = 0; index < originalImages.length; index++) {
      const originalUrl = originalImages[index];

      if (!originalUrl) {
        newThumbnails.push("");
        continue;
      }

      const existingThumbnail = existingThumbnails[index];

      if (existingThumbnail) {
        newThumbnails.push(existingThumbnail);
        stats.imagesSkipped++;
        continue;
      }

      hasMissingThumbnail = true;
      const thumbnail = await createThumbnail(
        originalUrl,
        product.id
      );

      newThumbnails.push(thumbnail.url);

      if (thumbnail.uploadedPath) {
        uploadedPaths.push(thumbnail.uploadedPath);
      }

      console.log(
        `Product ${product.id}: ${
          APPLY ? "generated" : "would generate"
        } thumbnail ${index + 1}/${originalImages.length}`
      );
    }

    if (!APPLY || !hasMissingThumbnail) {
        return;
      }

    const [mainThumbnail, ...galleryThumbnails] = newThumbnails;

    const { error } = await supabase
      .from(TABLE)
      .update({
        image_thumbnail: mainThumbnail || null,
        images_thumbnail: galleryThumbnails,
      })
      .eq("id", product.id);

    if (error) {
      throw error;
    }

    stats.productsUpdated++;
  } catch (error) {
    // Remove only files uploaded during this product's migration.
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await supabase.storage
        .from(BUCKET)
        .remove(uploadedPaths);

      if (cleanupError) {
        console.error(
          `Product ${product.id}: cleanup failed:`,
          cleanupError.message
        );
      }
    }

    throw error;
  }
}

async function main() {
  console.log("\nRamani product thumbnail migration");
  console.log(
    `Mode: ${APPLY ? "APPLY - uploads enabled" : "DRY RUN - no changes"}`
  );
  console.log(`Batch size: ${BATCH_SIZE}\n`);

  let from = 0;

  while (true) {
    const to = from + BATCH_SIZE - 1;

    const { data, error } = await supabase
      .from(TABLE)
      .select(
        "id,image,images,image_thumbnail,images_thumbnail"
      )
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      throw error;
    }

    const products = (data ?? []) as ProductRow[];

    if (products.length === 0) {
      break;
    }

    for (const product of products) {
      stats.productsScanned++;

      try {
        await processProduct(product);
      } catch (error) {
        stats.failedProducts++;

        console.error(
          `Product ${product.id} failed:`,
          error instanceof Error ? error.message : error
        );
      }
    }

    from += BATCH_SIZE;

    if (products.length < BATCH_SIZE) {
      break;
    }
  }

  console.log("\nMigration summary");
  console.log("-----------------");
  console.log(`Products scanned: ${stats.productsScanned}`);
  console.log(`Products updated: ${stats.productsUpdated}`);
  console.log(
    `Thumbnails generated: ${stats.thumbnailsGenerated}`
  );
  console.log(
    `Thumbnails that would be generated: ${stats.thumbnailsWouldGenerate}`
  );
  console.log(`Images skipped: ${stats.imagesSkipped}`);
  console.log(`Failed products: ${stats.failedProducts}`);

  if (!APPLY) {
    console.log(
      "\nDry run completed. No files or database records were changed."
    );
  }
}

main().catch((error) => {
  console.error("\nMigration stopped:", error);
  process.exitCode = 1;
});
