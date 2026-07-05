import "server-only";

import { getSupabaseReadClient, getSupabaseWriteClient } from "@/lib/supabase/server";
import {
  getSupabaseStorageBucket,
  hasSupabaseStorageConfig
} from "@/lib/supabase/env";

type UploadedPhotoPaths = {
  coverPath: string | null;
  galleryPaths: string[];
  failedCount: number;
};

type UploadedAvatarPath = {
  path: string | null;
  error: "invalid_file" | "storage_unavailable" | "upload_failed" | null;
};

function isLikelyImageExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.trim().toLowerCase() ?? "";
  return ["jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "heif"].includes(extension);
}

function isImageFile(file: File | null | undefined): file is File {
  return Boolean(
    file &&
      file.size > 0 &&
      (file.type.startsWith("image/") || isLikelyImageExtension(file.name))
  );
}

function getFileExtension(file: File) {
  const rawExtension = file.name.split(".").pop()?.trim().toLowerCase();

  if (rawExtension) {
    return rawExtension.replace(/[^a-z0-9]/g, "") || "jpg";
  }

  if (file.type === "image/png") {
    return "png";
  }

  if (file.type === "image/webp") {
    return "webp";
  }

  return "jpg";
}

function getUploadContentType(file: File) {
  if (file.type && file.type.trim().length > 0) {
    return file.type;
  }

  switch (getFileExtension(file)) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    case "heic":
      return "image/heic";
    case "heif":
      return "image/heif";
    case "jpeg":
    case "jpg":
    default:
      return "image/jpeg";
  }
}

function createStorageFilePath(input: {
  sellerId: string;
  productId: string;
  kind: "cover" | "gallery";
  index: number;
  file: File;
}) {
  const extension = getFileExtension(input.file);
  const suffix =
    input.kind === "cover" ? "cover" : `gallery-${input.index + 1}`;

  return `products/${input.sellerId}/${input.productId}/${Date.now()}-${suffix}.${extension}`;
}

function createSellerAvatarFilePath(input: {
  sellerId: string;
  file: File;
}) {
  const extension = getFileExtension(input.file);
  return `profiles/${input.sellerId}/${Date.now()}-avatar.${extension}`;
}

export function isExternalPhotoUrl(value: string) {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:")
  );
}

export function resolveProductPhotoUrl(storagePath: string) {
  if (!storagePath) {
    return storagePath;
  }

  if (isExternalPhotoUrl(storagePath)) {
    return storagePath;
  }

  const supabase = getSupabaseReadClient();

  if (!supabase) {
    return storagePath;
  }

  const { data } = supabase.storage
    .from(getSupabaseStorageBucket())
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export async function uploadSellerAvatarFile(input: {
  sellerId: string;
  file: File | null | undefined;
}): Promise<UploadedAvatarPath> {
  if (!input.file || input.file.size <= 0) {
    return {
      path: null,
      error: "invalid_file"
    };
  }

  if (!hasSupabaseStorageConfig()) {
    return {
      path: null,
      error: "storage_unavailable"
    };
  }

  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return {
      path: null,
      error: "storage_unavailable"
    };
  }

  if (!isImageFile(input.file)) {
    return {
      path: null,
      error: "invalid_file"
    };
  }

  const bucket = getSupabaseStorageBucket();
  const filePath = createSellerAvatarFilePath({
    sellerId: input.sellerId,
    file: input.file
  });

  const uploadResult = await supabase.storage
    .from(bucket)
    .upload(filePath, Buffer.from(await input.file.arrayBuffer()), {
      contentType: getUploadContentType(input.file),
      upsert: true
    });

  if (uploadResult.error) {
    return {
      path: null,
      error: "upload_failed"
    };
  }

  return {
    path: filePath,
    error: null
  };
}

export async function uploadProductPhotoFiles(input: {
  sellerId: string;
  productId: string;
  coverFile?: File | null;
  galleryFiles?: File[];
}): Promise<UploadedPhotoPaths> {
  if (!hasSupabaseStorageConfig()) {
    return {
      coverPath: null,
      galleryPaths: [],
      failedCount: 0
    };
  }

  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return {
      coverPath: null,
      galleryPaths: [],
      failedCount: 0
    };
  }

  const bucket = getSupabaseStorageBucket();
  let coverPath: string | null = null;
  const galleryPaths: string[] = [];
  let failedCount = 0;

  if (isImageFile(input.coverFile)) {
    const filePath = createStorageFilePath({
      sellerId: input.sellerId,
      productId: input.productId,
      kind: "cover",
      index: 0,
      file: input.coverFile
    });

    const uploadResult = await supabase.storage
      .from(bucket)
      .upload(filePath, Buffer.from(await input.coverFile.arrayBuffer()), {
        contentType: getUploadContentType(input.coverFile),
        upsert: true
      });

    if (!uploadResult.error) {
      coverPath = filePath;
    } else {
      failedCount += 1;
    }
  }

  const galleryFiles = input.galleryFiles ?? [];

  for (const [index, file] of galleryFiles.entries()) {
    if (!isImageFile(file)) {
      continue;
    }

    const filePath = createStorageFilePath({
      sellerId: input.sellerId,
      productId: input.productId,
      kind: "gallery",
      index,
      file
    });

    const uploadResult = await supabase.storage
      .from(bucket)
      .upload(filePath, Buffer.from(await file.arrayBuffer()), {
        contentType: getUploadContentType(file),
        upsert: true
      });

    if (!uploadResult.error) {
      galleryPaths.push(filePath);
    } else {
      failedCount += 1;
    }
  }

  return {
    coverPath,
    galleryPaths,
    failedCount
  };
}
