"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent
} from "react";
import { useFormStatus } from "react-dom";

import {
  deleteSellerListingPhotoAction,
  upsertSellerListingAction
} from "@/app/vendeur/annonces/actions";
import { MAX_PRODUCT_INSTALLMENTS, MIN_PRODUCT_INSTALLMENTS } from "@/lib/products/metadata";
import type { SellerListingEditorContext } from "@/lib/sellers/store";

type SellerListingFormProps = {
  autoOpenGallery?: boolean;
  context: SellerListingEditorContext;
  errorCode?: string;
  mode: "create" | "edit";
  redirectTo: string;
};

type CoverCropPreset = "landscape" | "square" | "portrait";
type CoverNaturalSize = {
  width: number;
  height: number;
};

type CoverDragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startCenterX: number;
  startCenterY: number;
};

type GalleryDraftItem = {
  id: string;
  kind: "existing" | "new";
  previewUrl: string;
  displayName: string;
  existingStorageValue?: string;
  file?: File;
};

const CATEGORY_OPTIONS = [
  { value: "bovins", label: "Bovins" },
  { value: "ovins", label: "Ovins" },
  { value: "caprins", label: "Caprins" },
  { value: "volailles", label: "Volailles" }
] as const;

const CROP_PRESET_OPTIONS: Array<{
  value: CoverCropPreset;
  label: string;
  aspectRatio: number;
}> = [
  { value: "landscape", label: "Paysage", aspectRatio: 4 / 3 },
  { value: "square", label: "Carre", aspectRatio: 1 },
  { value: "portrait", label: "Portrait", aspectRatio: 4 / 5 }
];

function getErrorMessage(errorCode?: string) {
  switch (errorCode) {
    case "invalid_location":
      return "Indiquez l'endroit ou se trouve l'animal.";
    case "invalid_quantity":
      return "Indiquez une quantite valide.";
    case "invalid_title":
      return "Si vous ajoutez un titre, rendez-le un peu plus precis.";
    case "invalid_price":
      return "Le prix doit etre superieur a zero.";
    case "invalid_deposit":
      return "L'acompte doit etre positif et ne pas depasser le prix total.";
    case "invalid_photos":
      return "Ajoutez au moins une photo pour publier l'annonce.";
    case "listing_locked":
      return "Une reservation est en cours. Le prix, la quantite, la localisation et les infos de vente restent bloques jusqu'a la fin de la commande.";
    case "not_found":
      return "Cette annonce est introuvable ou n'appartient pas a cette session vendeur.";
    case "not_allowed":
      return "La session vendeur n'est pas valide pour enregistrer cette annonce.";
    case "save_failed":
      return "L'enregistrement a echoue. On pourra retenter juste apres.";
    default:
      return null;
  }
}

function isDisplayableImageUrl(value: string) {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:") ||
    value.startsWith("blob:")
  );
}

function revokeIfBlobUrl(value?: string | null) {
  if (value && value.startsWith("blob:")) {
    URL.revokeObjectURL(value);
  }
}

function getCoverAspectRatio(preset: CoverCropPreset) {
  return CROP_PRESET_OPTIONS.find((option) => option.value === preset)?.aspectRatio ?? 4 / 3;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getBaseCropDimensions(
  sourceWidth: number,
  sourceHeight: number,
  preset: CoverCropPreset
) {
  const targetAspectRatio = getCoverAspectRatio(preset);
  const sourceAspectRatio = sourceWidth / sourceHeight;

  if (sourceAspectRatio > targetAspectRatio) {
    return {
      width: Math.round(sourceHeight * targetAspectRatio),
      height: sourceHeight
    };
  }

  return {
    width: sourceWidth,
    height: Math.round(sourceWidth / targetAspectRatio)
  };
}

function clampCropCenter(input: {
  centerX: number;
  centerY: number;
  zoom: number;
  preset: CoverCropPreset;
  naturalSize: CoverNaturalSize;
}) {
  const baseCrop = getBaseCropDimensions(
    input.naturalSize.width,
    input.naturalSize.height,
    input.preset
  );
  const cropWidth = baseCrop.width / input.zoom;
  const cropHeight = baseCrop.height / input.zoom;
  const minCenterX = cropWidth / 2 / input.naturalSize.width;
  const maxCenterX = 1 - minCenterX;
  const minCenterY = cropHeight / 2 / input.naturalSize.height;
  const maxCenterY = 1 - minCenterY;

  return {
    centerX: clamp(input.centerX, minCenterX, maxCenterX),
    centerY: clamp(input.centerY, minCenterY, maxCenterY)
  };
}

async function getImageNaturalSize(file: File) {
  const image = await loadImageFromFile(file);
  return {
    width: image.naturalWidth,
    height: image.naturalHeight
  } satisfies CoverNaturalSize;
}

function buildInitialGalleryItems(context: SellerListingEditorContext) {
  return context.values.galleryPhotoUrls.reduce<GalleryDraftItem[]>(
    (items, storageValue, index) => {
      const previewCandidate =
        context.previewPhotos.galleryPhotoUrls[index] ?? storageValue;

      if (!previewCandidate || !isDisplayableImageUrl(previewCandidate)) {
        return items;
      }

      items.push({
        id: `existing-${index}-${storageValue}`,
        kind: "existing",
        previewUrl: previewCandidate,
        displayName: `Photo existante ${index + 1}`,
        existingStorageValue: storageValue
      });

      return items;
    },
    []
  );
}

function buildNewGalleryItems(files: FileList) {
  return Array.from(files).map((file, index) => ({
    id: `new-${Date.now()}-${index}-${file.name}`,
    kind: "new",
    previewUrl: URL.createObjectURL(file),
    displayName: file.name,
    file
  })) satisfies GalleryDraftItem[];
}

function moveArrayItem<T>(items: T[], fromIndex: number, delta: -1 | 1) {
  const nextIndex = fromIndex + delta;

  if (fromIndex < 0 || nextIndex < 0 || nextIndex >= items.length) {
    return items;
  }

  const nextItems = [...items];
  const [movedItem] = nextItems.splice(fromIndex, 1);
  nextItems.splice(nextIndex, 0, movedItem);
  return nextItems;
}

function renameFileWithSuffix(file: File, suffix: string, type: string) {
  const dotIndex = file.name.lastIndexOf(".");
  const baseName = dotIndex > 0 ? file.name.slice(0, dotIndex) : file.name;
  const extension = type === "image/png" ? "png" : "jpg";
  return `${baseName}-${suffix}.${extension}`;
}

function getResizeDimensions(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number
) {
  if (width <= maxWidth && height <= maxHeight) {
    return { width, height };
  }

  const ratio = Math.min(maxWidth / width, maxHeight / height);

  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio)
  };
}

function loadImageFromFile(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("image_load_failed"));
    };

    image.src = imageUrl;
  });
}

async function buildCroppedCoverFile(
  file: File,
  preset: CoverCropPreset,
  zoom: number,
  centerX: number,
  centerY: number
) {
  const image = await loadImageFromFile(file);
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  const targetAspectRatio = getCoverAspectRatio(preset);
  const baseCrop = getBaseCropDimensions(sourceWidth, sourceHeight, preset);
  const safeZoom = clamp(zoom, 1, 3);
  const cropWidth = Math.round(baseCrop.width / safeZoom);
  const cropHeight = Math.round(baseCrop.height / safeZoom);
  const clampedCenter = clampCropCenter({
    centerX,
    centerY,
    zoom: safeZoom,
    preset,
    naturalSize: {
      width: sourceWidth,
      height: sourceHeight
    }
  });
  const cropX = Math.round(clampedCenter.centerX * sourceWidth - cropWidth / 2);
  const cropY = Math.round(clampedCenter.centerY * sourceHeight - cropHeight / 2);

  const targetWidth =
    preset === "square" ? 1400 : preset === "portrait" ? 1200 : 1600;
  const targetHeight = Math.round(targetWidth / targetAspectRatio);
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const context2d = canvas.getContext("2d");

  if (!context2d) {
    return file;
  }

  context2d.drawImage(
    image,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    targetWidth,
    targetHeight
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.92);
  });

  if (!blob) {
    return file;
  }

  return new File(
    [blob],
    renameFileWithSuffix(file, `${preset}-crop`, "image/jpeg"),
    {
      type: "image/jpeg"
    }
  );
}

async function buildCompressedGalleryFile(file: File) {
  const image = await loadImageFromFile(file);
  const targetSize = getResizeDimensions(
    image.naturalWidth,
    image.naturalHeight,
    1600,
    1600
  );
  const canvas = document.createElement("canvas");
  canvas.width = targetSize.width;
  canvas.height = targetSize.height;
  const context2d = canvas.getContext("2d");

  if (!context2d) {
    return file;
  }

  context2d.drawImage(image, 0, 0, targetSize.width, targetSize.height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.84);
  });

  if (!blob) {
    return file;
  }

  if (
    blob.size >= file.size &&
    targetSize.width === image.naturalWidth &&
    targetSize.height === image.naturalHeight
  ) {
    return file;
  }

  return new File([blob], renameFileWithSuffix(file, "optimisee", "image/jpeg"), {
    type: "image/jpeg"
  });
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#063D25] transition hover:bg-[#EAF7EF] disabled:cursor-not-allowed disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Enregistrement en cours..." : label}
    </button>
  );
}

function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-[#344054]">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10 disabled:cursor-not-allowed disabled:bg-[#F2F4F7] disabled:text-[#667085] read-only:bg-[#F9FAFB] read-only:text-[#475467] ${props.className ?? ""}`}
    />
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10 disabled:cursor-not-allowed disabled:bg-[#F2F4F7] disabled:text-[#667085] ${props.className ?? ""}`}
    />
  );
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-[128px] rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10 disabled:cursor-not-allowed disabled:bg-[#F2F4F7] disabled:text-[#667085] read-only:bg-[#F9FAFB] read-only:text-[#475467] ${props.className ?? ""}`}
    />
  );
}

export function SellerListingForm({
  autoOpenGallery = false,
  context,
  errorCode,
  mode,
  redirectTo
}: SellerListingFormProps) {
  const errorMessage = getErrorMessage(errorCode);
  const submitLabel =
    mode === "create" ? "Publier l'annonce" : "Mettre a jour l'annonce";
  const criticalFieldsLocked = mode === "edit" && context.criticalFieldsLocked;
  const activeReservationLabel =
    context.activeReservationCount > 1
      ? `${context.activeReservationCount} reservations en cours`
      : context.activeReservationCount === 1
        ? "1 reservation en cours"
        : null;
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const coverPreviewFrameRef = useRef<HTMLDivElement | null>(null);
  const coverPreviewUrlRef = useRef<string | null>(null);
  const galleryItemsRef = useRef<GalleryDraftItem[]>([]);
  const coverDragStateRef = useRef<CoverDragState | null>(null);
  const hasAutoOpenedGalleryRef = useRef(false);

  const [coverCropPreset, setCoverCropPreset] =
    useState<CoverCropPreset>("landscape");
  const [coverSourceFile, setCoverSourceFile] = useState<File | null>(null);
  const [coverNaturalSize, setCoverNaturalSize] = useState<CoverNaturalSize | null>(null);
  const [coverZoom, setCoverZoom] = useState(1);
  const [coverCenterX, setCoverCenterX] = useState(0.5);
  const [coverCenterY, setCoverCenterY] = useState(0.5);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(
    context.previewPhotos.coverPhotoUrl && isDisplayableImageUrl(context.previewPhotos.coverPhotoUrl)
      ? context.previewPhotos.coverPhotoUrl
      : null
  );
  const [coverFileName, setCoverFileName] = useState<string>("");
  const [isPreparingCover, setIsPreparingCover] = useState(false);
  const [isPreparingGallery, setIsPreparingGallery] = useState(false);
  const [galleryItems, setGalleryItems] = useState<GalleryDraftItem[]>(() =>
    buildInitialGalleryItems(context)
  );

  const existingGalleryStorageValues = useMemo(
    () =>
      galleryItems
        .filter(
          (item): item is GalleryDraftItem & { existingStorageValue: string } =>
            item.kind === "existing" &&
            typeof item.existingStorageValue === "string" &&
            item.existingStorageValue.length > 0
        )
        .map((item) => item.existingStorageValue),
    [galleryItems]
  );

  const galleryOrdering = useMemo(() => {
    let newIndex = 0;

    return galleryItems
      .map((item) => {
        if (item.kind === "existing" && item.existingStorageValue) {
          return `existing:${encodeURIComponent(item.existingStorageValue)}`;
        }

        const token = `new:${newIndex}`;
        newIndex += 1;
        return token;
      })
      .join("\n");
  }, [galleryItems]);

  const newGalleryCount = useMemo(
    () => galleryItems.filter((item) => item.kind === "new").length,
    [galleryItems]
  );
  const hasSelectedPhotos = Boolean(
    coverSourceFile ||
      coverPreviewUrl ||
      galleryItems.length > 0 ||
      context.values.coverPhotoUrl ||
      context.values.galleryPhotoUrls.length > 0
  );
  const [createStep, setCreateStep] = useState<"photos" | "details">(() =>
    mode === "create" && !hasSelectedPhotos ? "photos" : "details"
  );
  const photoStepErrorMessage =
    mode === "create" && createStep === "photos" ? errorMessage : null;
  const detailsStepErrorMessage =
    errorMessage && !(mode === "create" && createStep === "photos")
      ? errorMessage
      : null;
  const hasUnlockedSalesFields = Boolean(
    hasSelectedPhotos
  );
  const createFlowPreviewItems = useMemo(
    () =>
      mode === "create"
        ? galleryItems.map((item, index) => ({
            id: item.id,
            label: index === 0 ? "Photo principale" : `Photo ${index + 1}`,
            previewUrl: item.previewUrl
          }))
        : [
            ...(coverPreviewUrl
              ? [
                  {
                    id: "cover-preview",
                    label: "Photo principale",
                    previewUrl: coverPreviewUrl
                  }
                ]
              : []),
            ...galleryItems.map((item, index) => ({
              id: item.id,
              label: `Photo ${index + 2}`,
              previewUrl: item.previewUrl
            }))
          ],
    [coverPreviewUrl, galleryItems, mode]
  );
  const quantityInputValue = useMemo(() => {
    const match = context.values.quantityLabel.match(/\d+/);
    return match?.[0] ?? "1";
  }, [context.values.quantityLabel]);

  useEffect(() => {
    coverPreviewUrlRef.current = coverPreviewUrl;
  }, [coverPreviewUrl]);

  useEffect(() => {
    galleryItemsRef.current = galleryItems;
  }, [galleryItems]);

  useEffect(() => {
    return () => {
      revokeIfBlobUrl(coverPreviewUrlRef.current);
      galleryItemsRef.current.forEach((item) => revokeIfBlobUrl(item.previewUrl));
    };
  }, []);

  useEffect(() => {
    if (!coverSourceFile) {
      return;
    }

    let isCancelled = false;
    const sourceFile = coverSourceFile;
    const timeout = window.setTimeout(() => {
      void prepareCoverPhoto();
    }, 120);

    async function prepareCoverPhoto() {
      setIsPreparingCover(true);

      try {
        const croppedFile = await buildCroppedCoverFile(
          sourceFile,
          coverCropPreset,
          coverZoom,
          coverCenterX,
          coverCenterY
        );

        if (isCancelled) {
          return;
        }

        const nextPreviewUrl = URL.createObjectURL(croppedFile);
        revokeIfBlobUrl(coverPreviewUrlRef.current);
        setCoverPreviewUrl(nextPreviewUrl);
        setCoverFileName(croppedFile.name);

        if (coverInputRef.current) {
          const transfer = new DataTransfer();
          transfer.items.add(croppedFile);
          coverInputRef.current.files = transfer.files;
        }
      } finally {
        if (!isCancelled) {
          setIsPreparingCover(false);
        }
      }
    }

    return () => {
      isCancelled = true;
      window.clearTimeout(timeout);
    };
  }, [coverCropPreset, coverSourceFile, coverZoom, coverCenterX, coverCenterY]);

  useEffect(() => {
    if (!galleryInputRef.current) {
      return;
    }

    const transfer = new DataTransfer();

    galleryItems.forEach((item) => {
      if (item.file) {
        transfer.items.add(item.file);
      }
    });

    galleryInputRef.current.files = transfer.files;
  }, [galleryItems]);

  useEffect(() => {
    if (
      mode !== "create" ||
      createStep !== "photos" ||
      !autoOpenGallery ||
      hasSelectedPhotos ||
      hasAutoOpenedGalleryRef.current
    ) {
      return;
    }

    hasAutoOpenedGalleryRef.current = true;
    const timeout = window.setTimeout(() => {
      galleryInputRef.current?.click();
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [autoOpenGallery, createStep, hasSelectedPhotos, mode]);

  async function applyCoverSourceFile(nextFile: File) {
    const naturalSize = await getImageNaturalSize(nextFile);
    setCoverNaturalSize(naturalSize);
    setCoverZoom(1);
    setCoverCenterX(0.5);
    setCoverCenterY(0.5);
    setCoverSourceFile(nextFile);
  }

  async function handleCoverFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null;

    if (!nextFile) {
      setCoverSourceFile(null);
      setCoverNaturalSize(null);
      setCoverZoom(1);
      setCoverCenterX(0.5);
      setCoverCenterY(0.5);
      setCoverFileName("");
      revokeIfBlobUrl(coverPreviewUrl);
      setCoverPreviewUrl(
        context.previewPhotos.coverPhotoUrl &&
          isDisplayableImageUrl(context.previewPhotos.coverPhotoUrl)
          ? context.previewPhotos.coverPhotoUrl
          : null
      );
      return;
    }

    await applyCoverSourceFile(nextFile);
  }

  async function handleGalleryFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFiles = event.target.files;

    if (!nextFiles || nextFiles.length === 0) {
      return;
    }

    setIsPreparingGallery(true);

    try {
      const optimizedFiles = await Promise.all(
        Array.from(nextFiles).map((file) => buildCompressedGalleryFile(file))
      );

      let galleryFiles = optimizedFiles;

      if (
        mode !== "create" &&
        !coverSourceFile &&
        !coverPreviewUrl &&
        !context.values.coverPhotoUrl &&
        optimizedFiles[0]
      ) {
        await applyCoverSourceFile(optimizedFiles[0]);
        galleryFiles = optimizedFiles.slice(1);
      }

      if (galleryFiles.length > 0) {
        const transfer = new DataTransfer();
        galleryFiles.forEach((file) => transfer.items.add(file));
        const nextGalleryItems = buildNewGalleryItems(transfer.files);
        setGalleryItems((current) => [...current, ...nextGalleryItems]);
      }
    } finally {
      setIsPreparingGallery(false);
    }

    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  }

  function removeGalleryItem(itemId: string) {
    setGalleryItems((current) => {
      const targetItem = current.find((item) => item.id === itemId);
      revokeIfBlobUrl(targetItem?.previewUrl);
      return current.filter((item) => item.id !== itemId);
    });
  }

  function moveGalleryItem(itemIndex: number, delta: -1 | 1) {
    setGalleryItems((current) => moveArrayItem(current, itemIndex, delta));
  }

  function resetGallerySelection() {
    setGalleryItems((current) => {
      current
        .filter((item) => item.kind === "new")
        .forEach((item) => revokeIfBlobUrl(item.previewUrl));
      return current.filter((item) => item.kind === "existing");
    });

    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  }

  function resetCoverSelection() {
    setCoverSourceFile(null);
    setCoverNaturalSize(null);
    setCoverZoom(1);
    setCoverCenterX(0.5);
    setCoverCenterY(0.5);
    setCoverFileName("");

    if (coverInputRef.current) {
      coverInputRef.current.value = "";
      const transfer = new DataTransfer();
      coverInputRef.current.files = transfer.files;
    }

    revokeIfBlobUrl(coverPreviewUrl);
    setCoverPreviewUrl(
      context.previewPhotos.coverPhotoUrl &&
        isDisplayableImageUrl(context.previewPhotos.coverPhotoUrl)
        ? context.previewPhotos.coverPhotoUrl
        : null
    );
  }

  function resetAllSelectedPhotos() {
    resetCoverSelection();
    resetGallerySelection();
  }

  function handleCoverPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!coverSourceFile || !coverNaturalSize || !coverPreviewFrameRef.current) {
      return;
    }

    coverDragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startCenterX: coverCenterX,
      startCenterY: coverCenterY
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleCoverPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (
      !coverSourceFile ||
      !coverNaturalSize ||
      !coverPreviewFrameRef.current ||
      !coverDragStateRef.current ||
      coverDragStateRef.current.pointerId !== event.pointerId
    ) {
      return;
    }

    const previewRect = coverPreviewFrameRef.current.getBoundingClientRect();

    if (previewRect.width <= 0 || previewRect.height <= 0) {
      return;
    }

    const baseCrop = getBaseCropDimensions(
      coverNaturalSize.width,
      coverNaturalSize.height,
      coverCropPreset
    );
    const cropWidth = baseCrop.width / coverZoom;
    const cropHeight = baseCrop.height / coverZoom;
    const deltaX = event.clientX - coverDragStateRef.current.startX;
    const deltaY = event.clientY - coverDragStateRef.current.startY;
    const nextCenter = clampCropCenter({
      centerX:
        coverDragStateRef.current.startCenterX -
        (deltaX / previewRect.width) * (cropWidth / coverNaturalSize.width),
      centerY:
        coverDragStateRef.current.startCenterY -
        (deltaY / previewRect.height) * (cropHeight / coverNaturalSize.height),
      zoom: coverZoom,
      preset: coverCropPreset,
      naturalSize: coverNaturalSize
    });

    setCoverCenterX(nextCenter.centerX);
    setCoverCenterY(nextCenter.centerY);
  }

  function handleCoverPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (
      coverDragStateRef.current &&
      coverDragStateRef.current.pointerId === event.pointerId
    ) {
      coverDragStateRef.current = null;
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <form
      action={upsertSellerListingAction}
      className="mx-auto grid w-[min(1240px,calc(100%-32px))] gap-10 pb-16"
      encType="multipart/form-data"
    >
      <input name="listingId" type="hidden" value={context.values.id ?? ""} />
      <input name="slug" type="hidden" value={context.values.slug ?? ""} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <input
        name="status"
        type="hidden"
        value={mode === "create" ? "published" : context.values.status}
      />
      {criticalFieldsLocked ? (
        <>
          <input name="category" type="hidden" value={context.values.category} />
          {context.values.paymentEligible ? (
            <input name="paymentEligible" type="hidden" value="on" />
          ) : null}
        </>
      ) : null}
      <input name="galleryOrdering" type="hidden" value={galleryOrdering} />
      <textarea
        className="hidden"
        name="galleryPhotoUrls"
        readOnly
        value={existingGalleryStorageValues.join("\n")}
      />
      <input
        accept="image/*"
        className="hidden"
        name="coverPhotoFile"
        onChange={handleCoverFileChange}
        ref={coverInputRef}
        type="file"
      />
      <input
        accept="image/*"
        className="hidden"
        multiple
        name="galleryPhotoFiles"
        onChange={handleGalleryFileChange}
        ref={galleryInputRef}
        type="file"
      />

      <section
        className={
          mode === "edit"
            ? "grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]"
            : "grid gap-6"
        }
      >
        {mode === "create" && createStep === "photos" ? (
          <article className="mx-auto w-full max-w-[860px] rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-7">
            <div className="flex flex-col gap-5 border-b border-[#EAECF0] pb-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Etape 1
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
                  Choisissez d&apos;abord les photos de l&apos;animal.
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#667085]">
                  Le bouton ouvre directement la galerie. La premiere photo devient la photo principale, puis vous passez a l&apos;etape suivante.
                </p>
              </div>

              {photoStepErrorMessage ? (
                <div className="rounded-[18px] border border-[#F7D7D9] bg-[#FFF7F7] px-4 py-4">
                  <p className="text-sm font-semibold text-[#B42318]">
                    Verification requise
                  </p>
                  <p className="mt-1 text-sm text-[#912018]">{photoStepErrorMessage}</p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 grid gap-6">
              <section className="rounded-[22px] border border-[#E4E7EC] bg-[#FCFDFC] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#101820]">
                      Photos selectionnees
                    </p>
                    <p className="mt-1 text-sm text-[#667085]">
                      {createFlowPreviewItems.length > 0
                        ? `${createFlowPreviewItems.length} image(s) prete(s).`
                        : "Aucune photo pour l'instant."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                      onClick={() => galleryInputRef.current?.click()}
                      type="button"
                    >
                      {createFlowPreviewItems.length > 0
                        ? "Ajouter d'autres photos"
                        : "Ouvrir la galerie"}
                    </button>
                    {createFlowPreviewItems.length > 0 ? (
                      <button
                        className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                        onClick={resetAllSelectedPhotos}
                        type="button"
                      >
                        Recommencer
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5">
                  {createFlowPreviewItems.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {createFlowPreviewItems.map((item, index) => (
                        <div
                          className="overflow-hidden rounded-[20px] border border-[#E4E7EC] bg-white"
                          key={item.id}
                        >
                          <img
                            alt={item.label}
                            className="h-48 w-full object-cover"
                            src={item.previewUrl}
                          />
                          <div className="border-t border-[#EAECF0] px-4 py-3">
                            <p className="text-sm font-semibold text-[#101820]">
                              {index === 0 ? "Photo principale" : item.label}
                            </p>
                            <p className="mt-1 text-xs text-[#667085]">
                              {index === 0
                                ? "Cette image servira de couverture de l'annonce."
                                : "Photo supplementaire visible dans la galerie."}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-[260px] items-center justify-center rounded-[20px] border border-dashed border-[#D0D5DD] bg-[#F7F9F8] px-6 text-center text-sm leading-6 text-[#667085]">
                      Touchez le bouton pour ouvrir la galerie, choisir une ou plusieurs images, puis cliquez sur suivant pour passer au remplissage de l&apos;annonce.
                    </div>
                  )}
                </div>

                <div className="mt-5 rounded-[18px] bg-white px-4 py-4 text-sm text-[#667085]">
                  {isPreparingCover || isPreparingGallery ? (
                    <span className="font-medium text-[#0B5D35]">
                      Optimisation des photos en cours...
                    </span>
                  ) : createFlowPreviewItems.length > 0 ? (
                    <span>
                      La premiere photo devient la couverture. Les autres seront affichees dans la galerie de l&apos;annonce.
                    </span>
                  ) : (
                    <span>
                      Choisissez les images de l&apos;animal. On vous montrera ensuite uniquement le formulaire d&apos;informations.
                    </span>
                  )}
                </div>

                {createFlowPreviewItems.length > 0 ? (
                  <div className="mt-5 flex justify-end">
                    <button
                      className="inline-flex items-center justify-center rounded-full bg-[#063D25] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#042B1A] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={isPreparingCover || isPreparingGallery}
                      onClick={() => setCreateStep("details")}
                      type="button"
                    >
                      Suivant
                    </button>
                  </div>
                ) : null}
              </section>
            </div>
          </article>
        ) : null}

        {mode === "edit" ? (
          <article className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-7">
          <div className="flex flex-col gap-5 border-b border-[#EAECF0] pb-6">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                Publication terrain
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#101820]">
                Mettez a jour les photos et les informations sans casser votre annonce.
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#667085]">
                Vendeur : <strong>{context.sellerName}</strong> - stockage :{" "}
                {context.storageMode === "supabase" ? "Supabase" : "Mode local"}
              </p>
            </div>

            {detailsStepErrorMessage ? (
              <div className="rounded-[18px] border border-[#F7D7D9] bg-[#FFF7F7] px-4 py-4">
                <p className="text-sm font-semibold text-[#B42318]">
                  Verification requise
                </p>
                <p className="mt-1 text-sm text-[#912018]">{detailsStepErrorMessage}</p>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid gap-6">
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)]">
              <section className="grid gap-4 rounded-[22px] border border-[#E4E7EC] bg-[#FCFDFC] p-5">
                <div>
                  <p className="text-sm font-semibold text-[#101820]">
                    Photo principale
                  </p>
                  <p className="mt-1 text-sm text-[#667085]">
                    Une image claire du boeuf, mouton ou lot. C&apos;est elle qui
                    rassure d&apos;abord l&apos;acheteur.
                  </p>
                </div>

                <div className="overflow-hidden rounded-[22px] border border-dashed border-[#D0D5DD] bg-[#F7F9F8]">
                  {coverPreviewUrl ? (
                    <div
                      className={`mx-auto w-full max-w-[520px] overflow-hidden bg-[#E8F1EC] ${
                        coverSourceFile ? "cursor-grab active:cursor-grabbing" : ""
                      }`}
                      onPointerDown={handleCoverPointerDown}
                      onPointerMove={handleCoverPointerMove}
                      onPointerUp={handleCoverPointerEnd}
                      onPointerCancel={handleCoverPointerEnd}
                      ref={coverPreviewFrameRef}
                      style={{ aspectRatio: String(getCoverAspectRatio(coverCropPreset)) }}
                    >
                      <img
                        alt="Apercu photo principale"
                        className="h-full w-full object-cover"
                        src={coverPreviewUrl}
                        style={{
                          objectPosition: `${coverCenterX * 100}% ${coverCenterY * 100}%`,
                          transform: coverSourceFile ? `scale(${coverZoom})` : undefined,
                          transformOrigin: "center center"
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-[260px] items-center justify-center px-6 text-center text-sm text-[#667085]">
                      Aucune image choisie pour le moment. Utilisez le bouton ci-dessous pour ouvrir la galerie.
                    </div>
                  )}
                </div>

                <div className="grid gap-3 rounded-[18px] bg-white p-4">
                  <div className="flex flex-wrap gap-2">
                    {CROP_PRESET_OPTIONS.map((option) => (
                      <button
                        aria-pressed={coverCropPreset === option.value}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                          coverCropPreset === option.value
                            ? "bg-[#0B5D35] text-white"
                            : "border border-[#D0D5DD] text-[#344054] hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                        }`}
                        key={option.value}
                        onClick={() => setCoverCropPreset(option.value)}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid gap-3 rounded-[16px] border border-[#E4E7EC] bg-[#F7F9F8] px-4 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#101820]">
                          Zoom libre
                        </p>
                        <p className="mt-1 text-xs text-[#667085]">
                          Glissez l&apos;image dans l&apos;aperçu pour choisir exactement la zone visible.
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                        {coverZoom.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      className="accent-[#0B5D35]"
                      max="3"
                      min="1"
                      onChange={(event) => setCoverZoom(Number(event.target.value))}
                      step="0.05"
                      type="range"
                      value={coverZoom}
                    />
                  </div>

                  <p className="text-xs leading-5 text-[#667085]">
                    Recadrage libre : choisissez un format, zoomez puis glissez l&apos;image.
                    {coverSourceFile
                      ? " La photo envoyee sera preparee automatiquement avec ce cadrage."
                      : " Choisissez une nouvelle photo pour activer le recadrage libre a l'envoi."}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                    onClick={() => coverInputRef.current?.click()}
                    type="button"
                  >
                    Choisir la photo principale
                  </button>
                  <button
                    className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                    onClick={resetCoverSelection}
                    type="button"
                  >
                    Retirer
                  </button>
                </div>

                <div className="rounded-[16px] bg-white px-4 py-3 text-sm text-[#667085]">
                  {isPreparingCover
                    ? "Preparation de la photo principale en cours..."
                    : coverFileName
                      ? `Photo prete : ${coverFileName}`
                      : context.values.coverPhotoUrl
                        ? "Une photo est deja enregistree pour cette annonce."
                        : "Aucun fichier choisi pour l'instant."}
                </div>
              </section>

              <section className="grid gap-4 rounded-[22px] border border-[#E4E7EC] bg-[#FCFDFC] p-5">
                <div>
                  <p className="text-sm font-semibold text-[#101820]">
                    Galerie de photos
                  </p>
                  <p className="mt-1 text-sm text-[#667085]">
                    Ajoutez plusieurs vues : profil, tete, taille, lot complet,
                    environnement de la ferme.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {galleryItems.length > 0 ? (
                    galleryItems.map((item, index) => (
                      <div
                        className="overflow-hidden rounded-[18px] border border-[#E4E7EC] bg-white"
                        key={item.id}
                      >
                        <img
                          alt={`Apercu galerie ${index + 1}`}
                          className="h-32 w-full object-cover"
                          src={item.previewUrl}
                        />
                        <div className="grid gap-3 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#101820]">
                                Position {index + 1}
                              </p>
                              <p className="mt-1 text-xs text-[#667085]">
                                {item.kind === "new"
                                  ? `Nouvelle photo - ${item.displayName}`
                                  : item.displayName}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#F2F4F7] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#475467]">
                              {item.kind === "new" ? "Nouvelle" : "Existante"}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              className="rounded-full border border-[#D0D5DD] px-3 py-2 text-xs font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={index === 0}
                              onClick={() => moveGalleryItem(index, -1)}
                              type="button"
                            >
                              Avant
                            </button>
                            <button
                              className="rounded-full border border-[#D0D5DD] px-3 py-2 text-xs font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={index === galleryItems.length - 1}
                              onClick={() => moveGalleryItem(index, 1)}
                              type="button"
                            >
                              Apres
                            </button>
                            {item.kind === "existing" && item.existingStorageValue ? (
                              <button
                                className="rounded-full border border-[#FDB022] px-3 py-2 text-xs font-semibold text-[#B54708] transition hover:bg-[#FFF7E8] sm:col-span-2"
                                formAction={deleteSellerListingPhotoAction}
                                formNoValidate
                                name="photoStoragePath"
                                type="submit"
                                value={item.existingStorageValue}
                              >
                                Supprimer maintenant
                              </button>
                            ) : null}
                            <button
                              className={`rounded-full border border-[#F2B8B5] px-3 py-2 text-xs font-semibold text-[#B42318] transition hover:bg-[#FFF5F4] ${
                                item.kind === "existing" ? "sm:col-span-2" : ""
                              }`}
                              onClick={() => removeGalleryItem(item.id)}
                              type="button"
                            >
                              {item.kind === "existing" ? "Retirer de l'ecran" : "Retirer"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full flex min-h-[160px] items-center justify-center rounded-[18px] border border-dashed border-[#D0D5DD] bg-[#F7F9F8] px-5 text-center text-sm text-[#667085]">
                      Pas encore de galerie. Ajoutez plusieurs photos pour mieux vendre l&apos;animal.
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                    onClick={() => galleryInputRef.current?.click()}
                    type="button"
                  >
                    Ajouter des photos depuis la galerie
                  </button>
                  <button
                    className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                    onClick={resetGallerySelection}
                    type="button"
                  >
                    Vider la selection
                  </button>
                </div>

                <div className="rounded-[16px] bg-white px-4 py-3 text-sm text-[#667085]">
                  {galleryItems.length > 0
                    ? `${galleryItems.length} photo(s) visibles dans l'ordre actuel, dont ${newGalleryCount} nouvelle(s) prete(s) a etre uploadee(s).`
                    : "Aucune photo supplementaire choisie pour l'instant."}
                  {isPreparingGallery ? (
                    <span className="mt-2 block font-medium text-[#0B5D35]">
                      Optimisation automatique des photos en cours...
                    </span>
                  ) : (
                    <span className="mt-2 block">
                      Les photos de galerie sont compressees automatiquement avant l&apos;upload pour accelerer la publication.
                    </span>
                  )}
                </div>
              </section>
            </div>

            <details className="rounded-[20px] border border-[#E4E7EC] bg-[#FCFDFC] p-5">
              <summary className="cursor-pointer text-sm font-semibold text-[#101820]">
                Options avancees photo
              </summary>
              <div className="mt-4 grid gap-4">
                <Field label="Photo de couverture via URL ou chemin">
                  <Input
                    defaultValue={context.values.coverPhotoUrl}
                    name="coverPhotoUrl"
                    placeholder="https://... ou chemin de stockage"
                  />
                </Field>
                <Field label="Ordre technique actuel de la galerie">
                  <Textarea
                    readOnly
                    value={existingGalleryStorageValues.join("\n")}
                  />
                </Field>
              </div>
            </details>
          </div>
        </article>
        ) : null}

        {mode === "edit" || (mode === "create" && createStep === "details") ? (
          <aside
            className={
              mode === "create"
                ? "mx-auto grid w-full max-w-[760px] gap-6"
                : "grid gap-6"
            }
          >
          {hasUnlockedSalesFields ? (
            <>
              {criticalFieldsLocked ? (
                <section className="rounded-[24px] border border-[#F7D7D9] bg-[#FFF7F7] px-5 py-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                  <p className="text-sm font-semibold text-[#B42318]">
                    Reservation active
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[#912018]">
                    {activeReservationLabel
                      ? `${activeReservationLabel}. `
                      : ""}
                    Le prix, l&apos;acompte, la quantite, la localisation et les autres
                    informations de vente restent verrouilles jusqu&apos;a la fin de la
                    commande.
                  </p>
                </section>
              ) : null}
              {mode === "create" ? (
                <section className="flex items-center justify-between rounded-[24px] border border-[#E4E7EC] bg-white px-5 py-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                      Etape 2
                    </p>
                    <p className="mt-1 text-sm text-[#667085]">
                      Remplissez maintenant les informations de l&apos;annonce.
                    </p>
                  </div>
                  <button
                    className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
                    onClick={() => setCreateStep("photos")}
                    type="button"
                  >
                    Modifier les photos
                  </button>
                </section>
              ) : null}
              {detailsStepErrorMessage ? (
                <section className="rounded-[20px] border border-[#F7D7D9] bg-[#FFF7F7] px-5 py-4">
                  <p className="text-sm font-semibold text-[#B42318]">
                    Verification requise
                  </p>
                  <p className="mt-1 text-sm text-[#912018]">{detailsStepErrorMessage}</p>
                </section>
              ) : null}
              {mode === "create" ? (
                <>
                  <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <div className="border-b border-[#EAECF0] pb-5">
                      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                        Infos de vente
                      </p>
                    </div>

                    <div className="mt-6 grid gap-4">
                      <Field label="Categorie">
                        <Select defaultValue={context.values.category} name="category">
                          {CATEGORY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      </Field>

                      <Field label="Localisation">
                        <Input
                          defaultValue={context.values.locationLabel}
                          name="locationLabel"
                          placeholder="Exemple : Koubri, Ouagadougou"
                          required
                        />
                      </Field>

                      <Field label="Quantite">
                        <Input
                          defaultValue={quantityInputValue}
                          min="1"
                          name="quantityLabel"
                          placeholder="Exemple : 1"
                          required
                          type="number"
                        />
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Prix total FCFA">
                          <Input
                            defaultValue={context.values.priceFcfa || ""}
                            min="0"
                            name="priceFcfa"
                            required
                            type="number"
                          />
                        </Field>

                        <Field label="Acompte minimum FCFA">
                          <Input
                            defaultValue={context.values.depositAmountFcfa || ""}
                            min="0"
                            name="depositAmountFcfa"
                            required
                            type="number"
                          />
                        </Field>
                      </div>

                      <Field label="Description courte">
                        <Textarea
                          defaultValue={context.values.summary}
                          name="summary"
                          placeholder="Decrivez l'essentiel en une ou deux phrases."
                        />
                      </Field>
                    </div>
                  </section>

                  <details className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                      Plus de details
                    </summary>

                    <div className="mt-6 grid gap-4">
                      <Field label="Titre">
                        <Input
                          defaultValue={context.values.title}
                          name="title"
                          placeholder="Optionnel"
                        />
                      </Field>

                      <Field label="Race">
                        <Input
                          defaultValue={context.values.species}
                          name="species"
                          placeholder="Optionnel"
                        />
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Age estime">
                          <Input
                            defaultValue={context.values.ageEstimate}
                            name="ageEstimate"
                            placeholder="Optionnel"
                          />
                        </Field>

                        <Field label="Poids estime">
                          <Input
                            defaultValue={context.values.weightEstimate}
                            name="weightEstimate"
                            placeholder="Optionnel"
                          />
                        </Field>
                      </div>

                      <Field label="Description complete">
                        <Textarea
                          className="min-h-[180px]"
                          defaultValue={context.values.description}
                          name="description"
                          placeholder="Optionnel"
                        />
                      </Field>

                      <div className="rounded-[18px] bg-[#F7F9F8] px-4 py-4">
                        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
                          <label className="flex gap-3 text-sm font-medium text-[#344054]">
                            <input
                              className="mt-0.5"
                              defaultChecked={context.values.paymentEligible}
                              name="paymentEligible"
                              type="checkbox"
                            />
                            <span>Paiement echelonne</span>
                          </label>

                          <Field label="Tranches max">
                            <Select
                              defaultValue={String(context.values.maxInstallments)}
                              name="maxInstallments"
                            >
                              {Array.from(
                                {
                                  length:
                                    MAX_PRODUCT_INSTALLMENTS - MIN_PRODUCT_INSTALLMENTS + 1
                                },
                                (_, index) => index + MIN_PRODUCT_INSTALLMENTS
                              ).map((count) => (
                                <option key={`max-installments-create-${count}`} value={count}>
                                  {count}
                                </option>
                              ))}
                            </Select>
                          </Field>
                        </div>
                      </div>
                    </div>
                  </details>

                  <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <SubmitButton label={submitLabel} />
                  </section>
                </>
              ) : (
                <>
                  <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <div className="border-b border-[#EAECF0] pb-5">
                      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                        Infos de vente
                      </p>
                      <p className="mt-2 text-sm text-[#667085]">
                        Renseignez ce qu&apos;un acheteur doit comprendre en moins de 30 secondes.
                      </p>
                    </div>

                    <div className="mt-6 grid gap-4">
                      <Field label="Titre">
                        <Input
                          defaultValue={context.values.title}
                          name="title"
                          placeholder="Exemple : Boeuf disponible"
                          readOnly={criticalFieldsLocked}
                        />
                      </Field>

                      <Field label="Categorie">
                        <Select
                          defaultValue={context.values.category}
                          disabled={criticalFieldsLocked}
                          name="category"
                        >
                          {CATEGORY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      </Field>

                      <Field label="Espece / race">
                        <Input
                          defaultValue={context.values.species}
                          name="species"
                          placeholder="Exemple : Zebu croise"
                          readOnly={criticalFieldsLocked}
                        />
                      </Field>

                      <Field label="Localisation">
                        <Input
                          defaultValue={context.values.locationLabel}
                          name="locationLabel"
                          placeholder="Exemple : Koubri, Ouagadougou"
                          readOnly={criticalFieldsLocked}
                        />
                      </Field>

                      <Field label="Quantite">
                        <Input
                          defaultValue={context.values.quantityLabel}
                          name="quantityLabel"
                          placeholder="Exemple : 1 ou 6"
                          readOnly={criticalFieldsLocked}
                        />
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Age estime">
                          <Input
                            defaultValue={context.values.ageEstimate}
                            name="ageEstimate"
                            placeholder="Exemple : 3 a 4 ans"
                          />
                        </Field>

                        <Field label="Poids estime">
                          <Input
                            defaultValue={context.values.weightEstimate}
                            name="weightEstimate"
                            placeholder="Exemple : 380 a 420 kg"
                          />
                        </Field>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Prix total FCFA">
                          <Input
                            defaultValue={context.values.priceFcfa || ""}
                            min="0"
                            name="priceFcfa"
                            readOnly={criticalFieldsLocked}
                            type="number"
                          />
                        </Field>

                        <Field label="Acompte minimum FCFA">
                          <Input
                            defaultValue={context.values.depositAmountFcfa || ""}
                            min="0"
                            name="depositAmountFcfa"
                            readOnly={criticalFieldsLocked}
                            type="number"
                          />
                        </Field>
                      </div>

                      <div className="rounded-[18px] bg-[#F7F9F8] px-4 py-4">
                        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
                          <label className="flex gap-3 text-sm font-medium text-[#344054]">
                            <input
                              className="mt-0.5"
                              defaultChecked={context.values.paymentEligible}
                              disabled={criticalFieldsLocked}
                              name="paymentEligible"
                              type="checkbox"
                            />
                            <span>Autoriser un acompte puis des echeances</span>
                          </label>

                          <Field label="Tranches max">
                            <Select
                              defaultValue={String(context.values.maxInstallments)}
                              name="maxInstallments"
                            >
                              {Array.from(
                                {
                                  length:
                                    MAX_PRODUCT_INSTALLMENTS - MIN_PRODUCT_INSTALLMENTS + 1
                                },
                                (_, index) => index + MIN_PRODUCT_INSTALLMENTS
                              ).map((count) => (
                                <option key={`max-installments-edit-${count}`} value={count}>
                                  {count}
                                </option>
                              ))}
                            </Select>
                          </Field>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <div className="border-b border-[#EAECF0] pb-5">
                      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                        Texte de l'annonce
                      </p>
                    </div>

                    <div className="mt-6 grid gap-4">
                      <Field label="Resume court">
                        <Textarea
                          defaultValue={context.values.summary}
                          name="summary"
                          placeholder="Une phrase claire qui aide l'acheteur a comprendre l'offre."
                        />
                      </Field>

                      <Field label="Description complete">
                        <Textarea
                          className="min-h-[180px]"
                          defaultValue={context.values.description}
                          name="description"
                          placeholder="Decris l'animal, la disponibilite et les infos utiles."
                        />
                      </Field>
                    </div>
                  </section>

                  <section className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
                    <SubmitButton label={submitLabel} />
                  </section>
                </>
              )}
            </>
          ) : null}
          </aside>
        ) : null}
      </section>
    </form>
  );
}
