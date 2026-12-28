import { AppError } from "@/shared/errors";

const SIDE = 384;

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new AppError("image_type"));
    reader.readAsDataURL(blob);
  });

/**
 * Cuts the middle square and draws it again as a small WebP. That also drops what a phone
 * hides inside a photo, such as where it was taken.
 */
export const shrinkPicture = async (file: File): Promise<string> => {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new AppError("image_type");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const side = Math.min(picture.width, picture.height);
  canvas
    .getContext("2d")
    ?.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  // Some older browsers can't write WebP and quietly hand back another kind.
  if (blob?.type !== "image/webp") throw new AppError("image_type");
  return await toBase64(blob);
};
