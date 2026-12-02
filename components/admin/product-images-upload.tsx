
"use client";

import { useState } from "react";
import {
  uploadProductImage,
  deleteProductImage,
} from "@/app/admin/actions";
import { X } from "lucide-react";

type Props = {
  mainImage?: string;
  galleryImages?: string[];
  mainImageThumbnail?: string;
  galleryImageThumbnails?: string[];
};

type ImageVariants = {
  main: File;
  thumbnail: File;
};

function verifyImageLoads(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();

    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

async function convertHeicToJpeg(file: File): Promise<File> {
  const { default: heic2any } = await import("heic2any");

  const converted = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.9,
  });

  const blob = Array.isArray(converted)
    ? converted[0]
    : converted;

  const name = file.name.replace(/\.(heic|heif)$/i, "") + ".jpg";

  return new File([blob], name, {
    type: "image/jpeg",
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("The selected image could not be read."));
    };

    image.src = objectUrl;
  });
}

async function canvasToWebP(
  image: HTMLImageElement,
  maxDimension: number,
  quality: number,
  fileName: string
): Promise<File> {
  const scale = Math.min(
    1,
    maxDimension / Math.max(
      image.naturalWidth,
      image.naturalHeight
    )
  );

  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);

  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not prepare the image.");
  }

  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", quality);
  });

  if (!blob) {
    throw new Error("Could not compress the image.");
  }

  return new File(
    [blob],
    `${fileName}.webp`,
    { type: "image/webp" }
  );
}

async function prepareImageVariants(
  file: File
): Promise<ImageVariants> {
  const extension = file.name.split(".").pop()?.toLowerCase();

  const isHeic =
    extension === "heic" ||
    extension === "heif" ||
    file.type === "image/heic" ||
    file.type === "image/heif";

  let preparedFile = file;

  if (isHeic) {
    preparedFile = await convertHeicToJpeg(file);
  }

  // Preserve animated GIFs.
  if (
    preparedFile.type === "image/gif" ||
    preparedFile.name.toLowerCase().endsWith(".gif")
  ) {
    return {
      main: preparedFile,
      thumbnail: preparedFile,
    };
  }

  const image = await loadImage(preparedFile);

  const baseName = preparedFile.name.replace(/\.[^/.]+$/, "");

  const [main, thumbnail] = await Promise.all([
    canvasToWebP(image, 1400, 0.82, baseName),
    canvasToWebP(image, 400, 0.75, `${baseName}-thumb`),
  ]);

  return { main, thumbnail };
}

async function removeUploadedImages(urls: string[]) {
  await Promise.allSettled(
    [...new Set(urls)].map((url) => deleteProductImage(url))
  );
}

async function uploadImageVariants(file: File) {
  const variants = await prepareImageVariants(file);

  const uploadedUrls: string[] = [];

  try {
    const mainResult = await uploadProductImage(variants.main);
    uploadedUrls.push(mainResult.publicUrl);

    let thumbnailUrl = mainResult.publicUrl;

    // GIF uses the same original file for both versions.
    if (variants.thumbnail !== variants.main) {
      const thumbnailResult = await uploadProductImage(
        variants.thumbnail
      );

      thumbnailUrl = thumbnailResult.publicUrl;
      uploadedUrls.push(thumbnailUrl);
    }

    const [mainValid, thumbnailValid] = await Promise.all([
      verifyImageLoads(mainResult.publicUrl),
      verifyImageLoads(thumbnailUrl),
    ]);

    if (!mainValid || !thumbnailValid) {
      throw new Error("An uploaded image could not be displayed.");
    }

    return {
      mainUrl: mainResult.publicUrl,
      thumbnailUrl,
    };
  } catch (error) {
    await removeUploadedImages(uploadedUrls);
    throw error;
  }
}

export default function ProductImagesUpload({
  mainImage = "",
  galleryImages = [],
  mainImageThumbnail = "",
  galleryImageThumbnails = [],
}: Props) {
  const [uploading, setUploading] = useState(false);

  const [image, setImage] = useState(mainImage);

  const [imageThumbnail, setImageThumbnail] = useState(
    mainImageThumbnail || mainImage
  );

  const [images, setImages] = useState<string[]>(galleryImages);

  const [imagesThumbnails, setImagesThumbnails] = useState<string[]>(
    galleryImageThumbnails.length === galleryImages.length
      ? galleryImageThumbnails
      : galleryImages
  );

  const [mainImageValid, setMainImageValid] = useState(Boolean(mainImage));

  async function uploadMainImage(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    setUploading(true);
    setMainImageValid(false);

    try {
      const result = await uploadImageVariants(file);

      setImage(result.mainUrl);
      setImageThumbnail(result.thumbnailUrl);
      setMainImageValid(true);
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while uploading the image."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function uploadGalleryImages(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files ?? []);

    if (!files.length) return;

    const remaining = 3 - images.length;

    if (remaining <= 0) {
      alert("Maximum 3 gallery images.");
      e.target.value = "";
      return;
    }

    const filesToUpload = files.slice(0, remaining);

    setUploading(true);

    const uploadedMain: string[] = [];
    const uploadedThumbnails: string[] = [];

    try {
      for (const file of filesToUpload) {
        try {
          const result = await uploadImageVariants(file);

          uploadedMain.push(result.mainUrl);
          uploadedThumbnails.push(result.thumbnailUrl);
        } catch (error) {
          console.error(error);

          alert(
            error instanceof Error
              ? error.message
              : "One gallery image could not be uploaded."
          );
        }
      }

      if (uploadedMain.length > 0) {
        setImages((previous) => [
          ...previous,
          ...uploadedMain,
        ]);

        setImagesThumbnails((previous) => [
          ...previous,
          ...uploadedThumbnails,
        ]);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function removeGalleryImage(index: number) {
    setImages((previous) =>
      previous.filter((_, i) => i !== index)
    );

    setImagesThumbnails((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  return (
    <div className="space-y-8">
      {/* Main Image */}
      <div className="rounded-xl border p-6">
        <h2 className="mb-4 text-lg font-semibold">
          Main Image
        </h2>

        <input
          type="file"
          accept="image/*,.heic,.heif"
          onChange={uploadMainImage}
          disabled={uploading}
        />

        {image && (
          <div className="mt-4">
            <img
              src={image}
              alt="Main"
              className="h-60 rounded-xl border object-cover"
              onError={() => setMainImageValid(false)}
              onLoad={() => setMainImageValid(true)}
            />

            {!mainImageValid && (
              <p className="mt-2 text-sm font-medium text-red-600">
                This image could not be displayed.
              </p>
            )}
          </div>
        )}

        {!image && (
          <p className="mt-3 text-sm text-gray-500">
            Please upload a main product image.
          </p>
        )}
      </div>

      {/* Gallery */}
      <div className="rounded-xl border p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Gallery Images
          </h2>

          <span className="text-sm text-gray-500">
            {images.length}/3
          </span>
        </div>

        {images.length < 3 && (
          <input
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            onChange={uploadGalleryImages}
            disabled={uploading}
          />
        )}

        <div className="mt-6 grid grid-cols-3 gap-4">
          {images.map((img, index) => (
            <div key={`${img}-${index}`} className="relative">
              <img
                src={imagesThumbnails[index] || img}
                alt=""
                className="h-36 w-full rounded-xl border object-cover"
              />

              <button
                type="button"
                onClick={() => removeGalleryImage(index)}
                className="absolute right-2 top-2 rounded-full bg-white p-1 shadow"
              >
                <X className="h-4 w-4 text-red-500" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {uploading && (
        <p className="text-sm text-gray-500">
          Preparing and uploading images...
        </p>
      )}

      <input type="hidden" name="image" value={image} />

      <input
        type="hidden"
        name="images"
        value={JSON.stringify(images)}
      />

      <input
        type="hidden"
        name="image_thumbnail"
        value={imageThumbnail}
      />

      <input
        type="hidden"
        name="images_thumbnail"
        value={JSON.stringify(imagesThumbnails)}
      />
    </div>
  );
}
