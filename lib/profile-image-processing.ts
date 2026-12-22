import sharp from "sharp"

import {
  maxProfileImageBytes,
  profileImageCropAreaSchema,
} from "@/lib/profile-image-shared"

const imageOptions = { failOn: "error" as const, limitInputPixels: 40_000_000 }
const supportedFormats = new Set(["jpeg", "png", "webp", "avif", "gif", "tiff"])

export async function normalizeProfileImage(input: Buffer, cropArea: unknown) {
  const crop = profileImageCropAreaSchema.parse(cropArea)
  const metadata = await sharp(input, imageOptions).metadata()
  if (!metadata.format || !supportedFormats.has(metadata.format)) {
    throw new Error("Choose a supported image file.")
  }

  const oriented = await sharp(input, imageOptions).rotate().toBuffer()
  const source = sharp(oriented, imageOptions)
  const { width: imageWidth, height: imageHeight } = await source.metadata()
  if (!imageWidth || !imageHeight)
    throw new Error("Could not read image dimensions")

  if (
    crop.x + crop.width > imageWidth + 1 ||
    crop.y + crop.height > imageHeight + 1
  ) {
    throw new Error("The selected crop is outside the image.")
  }
  const left = Math.round(crop.x)
  const top = Math.round(crop.y)
  const right = Math.min(imageWidth, Math.round(crop.x + crop.width))
  const bottom = Math.min(imageHeight, Math.round(crop.y + crop.height))
  const width = right - left
  const height = bottom - top
  if (width < 1 || height < 1 || left >= imageWidth || top >= imageHeight) {
    throw new Error("The selected crop is outside the image.")
  }

  for (const dimension of [512, 448, 384, 320]) {
    for (const quality of [88, 84, 80, 76]) {
      const output = await source
        .clone()
        .extract({ left, top, width, height })
        .resize(dimension, dimension, {
          fit: "cover",
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true })
      if (
        output.info.format === "webp" &&
        output.data.byteLength <= maxProfileImageBytes
      ) {
        return output.data
      }
    }
  }
  throw new Error("The optimized image exceeds the 300 KB limit")
}
