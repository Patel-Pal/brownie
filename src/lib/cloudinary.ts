import crypto from "crypto";

/** Upload folder is fixed on the server so clients cannot write to arbitrary folders. */
export const PRODUCT_UPLOAD_FOLDER = "brownie-buddies/products";
export const ALLOWED_IMAGE_FORMATS = "jpg,png,webp";
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  maxBytes: number;
}

/**
 * Creates a signed upload payload so the browser can upload directly to Cloudinary
 * without exposing the API secret. Allowed formats and folder are part of the signature.
 */
export function createUploadSignature(): UploadSignature {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured. Set CLOUDINARY_* variables in .env.local.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string | number> = {
    allowed_formats: ALLOWED_IMAGE_FORMATS,
    folder: PRODUCT_UPLOAD_FOLDER,
    timestamp,
  };

  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const signature = crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: PRODUCT_UPLOAD_FOLDER,
    allowedFormats: ALLOWED_IMAGE_FORMATS,
    maxBytes: MAX_UPLOAD_BYTES,
  };
}
