import {
  MAX_IMAGE_DIMENSION,
  MAX_IMAGE_OUTPUT_BYTES
} from "@/lib/image-constraints";

/**
 * Browser-side square cropping. Kept apart from the crop editor component so
 * callers that only need the default crop don't pull the editor's UI code.
 * Every stored image is 1:1.
 */

export type ImageSize = { width: number; height: number };
export type EditorState = { centerX: number; centerY: number; zoom: number };
export type CropRect = { x: number; y: number; width: number; height: number };

export type ProcessedClientImage = {
  file: File;
  width: number;
  height: number;
};

export const INITIAL_CROP_STATE: EditorState = { centerX: 0.5, centerY: 0.5, zoom: 1 };

export function loadBrowserImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo leer la imagen."));
    image.src = url;
  });
}

/** The largest centred square, as fractions of the image's width and height. */
export function initialCropSize(size: ImageSize) {
  const imageRatio = size.width / size.height;
  return imageRatio >= 1
    ? { width: 1 / imageRatio, height: 1 }
    : { width: 1, height: imageRatio };
}

export function cropRectFor(size: ImageSize, state: EditorState): CropRect {
  const base = initialCropSize(size);
  const width = base.width / state.zoom;
  const height = base.height / state.zoom;
  const centerX = Math.min(Math.max(state.centerX, width / 2), 1 - width / 2);
  const centerY = Math.min(Math.max(state.centerY, height / 2), 1 - height / 2);
  return {
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

async function compressCanvas(canvas: HTMLCanvasElement) {
  const qualities = [0.78, 0.68, 0.58, 0.48, 0.38, 0.3];
  for (const quality of qualities) {
    const blob = await canvasToBlob(canvas, "image/webp", quality);
    if (blob && blob.size <= MAX_IMAGE_OUTPUT_BYTES) {
      return { blob, type: "image/webp" as const, extension: "webp" as const };
    }
  }
  for (const quality of [...qualities, 0.2, 0.12]) {
    const blob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= MAX_IMAGE_OUTPUT_BYTES) {
      return { blob, type: "image/jpeg" as const, extension: "jpg" as const };
    }
  }
  throw new Error("No pudimos preparar la foto. Prueba con otra.");
}

export async function renderCrop(
  sourceUrl: string,
  sourceName: string,
  size: ImageSize,
  crop: CropRect,
  rotation = 0
): Promise<ProcessedClientImage> {
  const image = await loadBrowserImage(sourceUrl);
  const sourceWidth = crop.width * size.width;
  const sourceHeight = crop.height * size.height;
  // Rounding can leave the crop a pixel off square; trim to the shorter side.
  const drawSide = Math.min(sourceWidth, sourceHeight);
  const side = Math.max(1, Math.min(Math.round(drawSide), MAX_IMAGE_DIMENSION));
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar el lienzo de recorte.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, side, side);
  const sourceX = crop.x * size.width + (sourceWidth - drawSide) / 2;
  const sourceY = crop.y * size.height + (sourceHeight - drawSide) / 2;
  const scale = side / drawSide;
  context.setTransform(scale, 0, 0, scale, -sourceX * scale, -sourceY * scale);
  if (rotation === 90) {
    context.translate(image.naturalHeight, 0);
    context.rotate(Math.PI / 2);
  } else if (rotation === 180) {
    context.translate(image.naturalWidth, image.naturalHeight);
    context.rotate(Math.PI);
  } else if (rotation === 270) {
    context.translate(0, image.naturalWidth);
    context.rotate(-Math.PI / 2);
  }
  context.drawImage(image, 0, 0);
  context.resetTransform();
  const encoded = await compressCanvas(canvas);
  const stem = sourceName.replace(/\.[^.]+$/, "") || "imagen";
  return {
    file: new File([encoded.blob], `${stem}.${encoded.extension}`, {
      type: encoded.type
    }),
    width: side,
    height: side
  };
}

/** The centred square crop, used before anyone opens the editor. */
export async function createDefaultCroppedImage(source: File) {
  const sourceUrl = URL.createObjectURL(source);
  try {
    const image = await loadBrowserImage(sourceUrl);
    const size = { width: image.naturalWidth, height: image.naturalHeight };
    return await renderCrop(
      sourceUrl,
      source.name,
      size,
      cropRectFor(size, INITIAL_CROP_STATE)
    );
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
