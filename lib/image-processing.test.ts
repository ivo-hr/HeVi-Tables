import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  MAX_IMAGE_DIMENSION,
  MAX_IMAGE_OUTPUT_BYTES
} from "@/lib/image-constraints";
import { prepareStoredImage } from "@/lib/image-processing";

describe("prepareStoredImage", () => {
  it("normalizes a large photo to WebP within the global limits", async () => {
    const source = await sharp({
      create: {
        width: 1600,
        height: 1600,
        channels: 3,
        background: { r: 48, g: 132, b: 99 }
      }
    })
      .jpeg({ quality: 95 })
      .toBuffer();
    const file = new File([source], "foto.jpg", { type: "image/jpeg" });

    const result = await prepareStoredImage(file);

    expect(result.contentType).toBe("image/webp");
    expect(result.width).toBe(MAX_IMAGE_DIMENSION);
    expect(result.height).toBe(MAX_IMAGE_DIMENSION);
    expect(result.data.byteLength).toBeLessThanOrEqual(MAX_IMAGE_OUTPUT_BYTES);
  });

  it("crops wide images to a 512×512 square", async () => {
    const source = await sharp({
      create: {
        width: 1400,
        height: 700,
        channels: 3,
        background: { r: 110, g: 75, b: 170 }
      }
    })
      .png()
      .toBuffer();
    const file = new File([source], "panoramica.png", { type: "image/png" });

    const result = await prepareStoredImage(file);

    expect(result.width).toBe(MAX_IMAGE_DIMENSION);
    expect(result.height).toBe(MAX_IMAGE_DIMENSION);
    expect(result.data.byteLength).toBeLessThanOrEqual(MAX_IMAGE_OUTPUT_BYTES);
  });

  it("crops small images to a square without enlarging them", async () => {
    const source = await sharp({
      create: { width: 200, height: 300, channels: 3, background: { r: 1, g: 2, b: 3 } }
    })
      .png()
      .toBuffer();
    const result = await prepareStoredImage(
      new File([source], "small.png", { type: "image/png" })
    );

    expect(result.width).toBe(200);
    expect(result.height).toBe(200);
  });

  it("crops EXIF-rotated photos to a square", async () => {
    const source = await sharp({
      create: { width: 900, height: 600, channels: 3, background: { r: 9, g: 9, b: 9 } }
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const result = await prepareStoredImage(
      new File([source], "rotada.jpg", { type: "image/jpeg" })
    );

    expect(result.width).toBe(MAX_IMAGE_DIMENSION);
    expect(result.height).toBe(MAX_IMAGE_DIMENSION);
  });

  it("rejects formats outside the supported image set", async () => {
    const file = new File(["not an image"], "archivo.gif", { type: "image/gif" });

    await expect(prepareStoredImage(file)).rejects.toThrow(
      "La imagen debe ser JPG, PNG o WebP."
    );
  });
});
