import {
  isAcceptedImageType,
  MAX_IMAGE_DIMENSION,
  MAX_IMAGE_OUTPUT_BYTES,
  MAX_IMAGE_SOURCE_BYTES
} from "@/lib/image-constraints";

type StoredImage = {
  data: Buffer;
  contentType: "image/webp";
  extension: "webp";
  width: number;
  height: number;
};

/**
 * Re-encodes an upload as a square WebP no larger than 512×512. The browser
 * already crops to 1:1; anything that arrives otherwise is centre-cropped, so
 * every stored image is square. Small images are cropped but never enlarged.
 */
export async function prepareStoredImage(file: File): Promise<StoredImage> {
  if (!isAcceptedImageType(file.type)) {
    throw new Error("La imagen debe ser JPG, PNG o WebP.");
  }
  if (file.size > MAX_IMAGE_SOURCE_BYTES) {
    throw new Error("La imagen original no puede superar 4 MB.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  // Loaded here rather than at the top: this module is reachable from every
  // page that uses a table action, and sharp's native binary would otherwise
  // load on each cold start even when nothing is being uploaded.
  const { default: sharp } = await import("sharp");
  const source = sharp(input, {
    failOn: "error",
    limitInputPixels: 40_000_000
  });
  // EXIF rotation swaps width and height, which doesn't change the shorter side.
  const { width = 0, height = 0 } = await source.metadata();
  const side = Math.min(width, height, MAX_IMAGE_DIMENSION);
  if (side < 1) {
    throw new Error("No se pudo leer la imagen.");
  }
  const image = source
    .rotate()
    .resize(side, side, { fit: "cover", position: "centre" });

  for (const quality of [72, 62, 52, 42, 32]) {
    const result = await image
      .clone()
      .webp({ quality, effort: 5, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });

    if (
      result.info.width <= MAX_IMAGE_DIMENSION &&
      result.info.height <= MAX_IMAGE_DIMENSION &&
      result.data.byteLength <= MAX_IMAGE_OUTPUT_BYTES
    ) {
      return {
        data: result.data,
        contentType: "image/webp",
        extension: "webp",
        width: result.info.width,
        height: result.info.height
      };
    }
  }

  throw new Error("No se pudo comprimir la imagen lo suficiente.");
}
