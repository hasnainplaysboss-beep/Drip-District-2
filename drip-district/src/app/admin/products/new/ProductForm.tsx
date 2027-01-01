
"use client";

import { useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Variant = {
  id: number;
  size: string;
  colour: string;
  delivery: string;
  price: string;
  stock: string;
};

type ExistingProduct = {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  images: string[];
  imageColours?: string[];
  featured: boolean;
  active: boolean;
  variants: {
    size: string | null;
    colour: string | null;
    deliveryRegion: string;
    pricePence: number;
    stock: number;
  }[];
};

type SelectedImage = {
  id: string;
  file: File;
  preview: string;
  cropTransform?: string;
  cropPosition?: { x: number; y: number; zoom: number };
  uploadStatus: "uploading" | "uploaded" | "failed";
  uploadedUrl?: string;
  uploadError?: string;
};

function applyCloudinaryCrop(url: string, transform?: string) {
  if (!transform) return url;
  const marker = "/image/upload/";
  const index = url.indexOf(marker);
  if (index === -1) return url;
  const insertAt = index + marker.length;
  return `${url.slice(0, insertAt)}${transform}/${url.slice(insertAt)}`;
}

const categories = [
  "Mens Clothing",
  "Womens Clothing",
  "Electronics",
  "Mens Accessories",
  "Womens Accessories",
  "Mens Footwear",
  "Womens Footwear",
  "UK",
];

const fieldStyle = {
  width: "100%",
  padding: "14px",
  border: "1px solid #777",
  background: "#fff",
  color: "#111",
  fontSize: "16px",
  boxSizing: "border-box" as const,
};

const labelStyle = {
  display: "grid",
  gap: "9px",
  fontWeight: 600,
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function isSupportedImage(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (
    file.type.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp", "gif", "avif", "heic", "heif"].includes(extension || "")
  );
}

async function compressImage(file: File): Promise<File> {
  const canvas = document.createElement("canvas");
  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;
  let width = 0;
  let height = 0;

  try {
    try {
      bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
    } catch {
      objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error(`Could not read "${file.name}". Try exporting it as a standard JPG or PNG.`));
      });
      width = image.naturalWidth;
      height = image.naturalHeight;
      const scale = Math.min(1, 1600 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    if (bitmap) {
      const scale = Math.min(1, 1600 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    }
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }

  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", attempt === 0 ? 0.80 : 0.68)
    );
    if (blob && blob.size <= 3.5 * 1024 * 1024) break;
    if (attempt < 3) {
      const nextWidth = Math.max(1, Math.round(canvas.width * 0.82));
      const nextHeight = Math.max(1, Math.round(canvas.height * 0.82));
      const resized = document.createElement("canvas");
      resized.width = nextWidth;
      resized.height = nextHeight;
      const context = resized.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(canvas, 0, 0, nextWidth, nextHeight);
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      canvas.getContext("2d")?.drawImage(resized, 0, 0);
    }
  }
  if (!blob || blob.size > 3.5 * 1024 * 1024) {
    throw new Error(`"${file.name}" could not be compressed enough to upload. Try a smaller or lower-resolution image.`);
  }
  const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
  return new File([blob], name, { type: "image/webp", lastModified: Date.now() });
}

function makeVariant(id: number): Variant {
  return {
    id,
    size: "",
    colour: "",
    delivery: "UK",
    price: "35",
    stock: "0",
  };
}

export default function ProductForm({
  initialProduct,
}: {
  initialProduct?: ExistingProduct;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(initialProduct?.title || "");
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [category, setCategory] = useState(
    initialProduct?.category || "Mens Clothing"
  );
  const [description, setDescription] = useState(
    initialProduct?.description || ""
  );

  const [existingImages, setExistingImages] = useState<string[]>(
    initialProduct?.images || []
  );

  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [photoOrder, setPhotoOrder] = useState<string[]>(
    (initialProduct?.images || []).map((url) => `existing:${url}`)
  );
  const [imageColourByPhotoId, setImageColourByPhotoId] = useState<Record<string, string>>(() =>
    Object.fromEntries((initialProduct?.images || []).map((url, index) => [
      `existing:${url}`,
      initialProduct?.imageColours?.[index] || "",
    ]))
  );
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<{ id: string; src: string; kind: "existing" | "new" } | null>(null);
  const [cropDimensions, setCropDimensions] = useState<{ width: number; height: number } | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);

  const [variants, setVariants] = useState<Variant[]>(
    initialProduct?.variants?.length
      ? initialProduct.variants.map((variant, index) => ({
          id: index + 1,
          size: variant.size || "",
          colour: variant.colour || "",
          delivery: variant.deliveryRegion,
          price: (variant.pricePence / 100).toFixed(2),
          stock: String(variant.stock),
        }))
      : [makeVariant(1)]
  );

  const [sizesInput, setSizesInput] = useState(
    [
      ...new Set(
        initialProduct?.variants
          ?.map((variant) => variant.size)
          .filter((size): size is string => Boolean(size)) || []
      ),
    ].join(", ")
  );

  const [coloursInput, setColoursInput] = useState(
    [
      ...new Set(
        initialProduct?.variants
          ?.map((variant) => variant.colour)
          .filter((colour): colour is string => Boolean(colour)) || []
      ),
    ].join(", ")
  );

  const [featured, setFeatured] = useState(
    initialProduct?.featured || false
  );
  const [active, setActive] = useState(
    initialProduct ? initialProduct.active : true
  );
  const [saving, setSaving] = useState(false);
  const [savingPhotoLinks, setSavingPhotoLinks] = useState(false);
  const [message, setMessage] = useState("");
  const [photoLinksMessage, setPhotoLinksMessage] = useState("");
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [selectedVariantIds, setSelectedVariantIds] = useState<number[]>([]);
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const [bulkDelivery, setBulkDelivery] = useState("");

  const isEditing = Boolean(initialProduct);

  async function uploadPreparedImages(images: SelectedImage[]) {
    if (!images.length) return;
    setSelectedImages((current) => current.map((image) =>
      images.some((pending) => pending.id === image.id)
        ? { ...image, uploadStatus: "uploading", uploadError: undefined }
        : image
    ));

    try {
      const signatureResponse = await fetch("/api/admin/products/upload-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const signature = await signatureResponse.json();
      if (!signatureResponse.ok || !signature.signature || !signature.cloudName || !signature.apiKey) {
        throw new Error(signature.error || "Could not prepare secure image uploads.");
      }

      let completed = 0;
      const results = await Promise.all(images.map(async (image) => {
        try {
          const imageForm = new FormData();
          imageForm.append("file", image.file);
          imageForm.append("api_key", signature.apiKey);
          imageForm.append("timestamp", String(signature.timestamp));
          imageForm.append("folder", signature.folder);
          imageForm.append("signature", signature.signature);
          const uploadResponse = await fetch(
            `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
            { method: "POST", body: imageForm }
          );
          const uploadResult = await uploadResponse.json();
          if (!uploadResponse.ok || !uploadResult.secure_url) {
            throw new Error(uploadResult.error?.message || "Cloudinary could not upload this photo.");
          }
          completed += 1;
          setSelectedImages((current) => current.map((item) => item.id === image.id
            ? { ...item, uploadStatus: "uploaded", uploadedUrl: uploadResult.secure_url, uploadError: undefined }
            : item
          ));
          setMessage(`Uploading photos... ${completed} of ${images.length} in this batch`);
          return true;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Upload failed. Try again.";
          setSelectedImages((current) => current.map((item) => item.id === image.id
            ? { ...item, uploadStatus: "failed", uploadError: errorMessage }
            : item
          ));
          return false;
        }
      }));
      if (results.every(Boolean)) setMessage("");
      else setMessage("Some photos failed to upload. Use RETRY UPLOAD on those photos before saving.");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Could not prepare secure image uploads.";
      setSelectedImages((current) => current.map((image) => images.some((item) => item.id === image.id)
        ? { ...image, uploadStatus: "failed", uploadError: errorMessage }
        : image
      ));
      setMessage(errorMessage);
    }
  }

  async function processImageFiles(files: File[]) {
    if (!files.length) return;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setMessage("Please choose image files only.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setMessage("Each image must be smaller than 10MB.");
        return;
      }
    }

    try {
      // Prepare and upload in parallel batches. Each batch starts uploading as
      // soon as compression finishes; saving the product is no longer involved.
      for (let start = 0; start < files.length; start += 5) {
        const batch = files.slice(start, start + 5);
        const prepared = await Promise.all(batch.map(async (originalFile) => {
          const file = await compressImage(originalFile);
          return {
            id: crypto.randomUUID(),
            file,
            preview: URL.createObjectURL(file),
            uploadStatus: "uploading" as const,
          } satisfies SelectedImage;
        }));
        setSelectedImages((current) => [...current, ...prepared]);
        setImageColourByPhotoId((current) => ({
          ...current,
          ...Object.fromEntries(prepared.map((image) => [`new:${image.id}`, ""])),
        }));
        setPhotoOrder((current) => [...current, ...prepared.map((image) => `new:${image.id}`)]);
        setMessage(`Photos prepared. Starting upload for ${Math.min(start + batch.length, files.length)} of ${files.length}...`);
        await uploadPreparedImages(prepared);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not prepare those photos. Please try again.");
    }
  }

  async function chooseImages(event: ChangeEvent<HTMLInputElement>) {
    await processImageFiles(Array.from(event.target.files || []));
    event.target.value = "";
  }

  const [isDraggingImages, setIsDraggingImages] = useState(false);

  function handleImageDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    setIsDraggingImages(true);
  }

  async function handleImageDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingImages(false);
    const files = Array.from(event.dataTransfer.files || []).filter((file) =>
      file.type.startsWith("image/")
    );
    if (!files.length) {
      setMessage("No image files were detected. Drag the photo files directly from Downloads into this box.");
      return;
    }
    await processImageFiles(files);
  }

  function removeExistingImage(url: string) {
    setImageColourByPhotoId((current) => {
      const next = { ...current };
      delete next[`existing:${url}`];
      return next;
    });
    setExistingImages((current) => current.filter((image) => image !== url));
    setPhotoOrder((current) => current.filter((id) => id !== `existing:${url}`));
  }

  function removeSelectedImage(id: string) {
    const selected = selectedImages.find((image) => image.id === id);
    if (selected?.preview.startsWith("blob:")) URL.revokeObjectURL(selected.preview);
    setImageColourByPhotoId((current) => {
      const next = { ...current };
      delete next[`new:${id}`];
      return next;
    });
    setSelectedImages((current) => current.filter((image) => image.id !== id));
    setPhotoOrder((current) => current.filter((photoId) => photoId !== `new:${id}`));
  }

  function movePhoto(targetId: string) {
    if (!draggedPhotoId || draggedPhotoId === targetId) return;
    setPhotoOrder((current) => {
      const next = [...current];
      const from = next.indexOf(draggedPhotoId);
      const to = next.indexOf(targetId);
      if (from < 0 || to < 0) return current;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDraggedPhotoId(null);
  }

  function movePhotoByStep(photoId: string, step: number) {
    setPhotoOrder((current) => {
      const from = current.indexOf(photoId);
      const to = from + step;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function openCropEditor(photo: { id: string; src: string; kind: "existing" | "new" }) {
    const selected = photo.kind === "new"
      ? selectedImages.find((image) => `new:${image.id}` === photo.id)
      : null;
    let cropSource = photo.src;
    if (photo.kind === "existing" && initialProduct) {
      const marker = "/image/upload/";
      const currentPath = photo.src.slice(photo.src.indexOf(marker) + marker.length);
      cropSource = initialProduct.images.find((originalUrl) => {
        const originalIndex = originalUrl.indexOf(marker);
        return originalIndex >= 0 && currentPath.endsWith(originalUrl.slice(originalIndex + marker.length));
      }) || photo.src;
    }
    setCropTarget({ ...photo, src: cropSource });
    setCropDimensions(null);
    setCropZoom(selected?.cropPosition?.zoom || 1);
    setCropX(selected?.cropPosition?.x ?? 50);
    setCropY(selected?.cropPosition?.y ?? 50);
  }

  function savePhotoCrop() {
    if (!cropTarget || !cropDimensions) return;
    const size = Math.max(1, Math.round(Math.min(cropDimensions.width, cropDimensions.height) / cropZoom));
    const x = Math.max(0, Math.round((cropDimensions.width - size) * cropX / 100));
    const y = Math.max(0, Math.round((cropDimensions.height - size) * cropY / 100));
    const transform = `c_crop,g_custom,w_${size},h_${size},x_${x},y_${y}`;

    if (cropTarget.kind === "existing") {
      const currentUrl = cropTarget.id.slice("existing:".length);
      const croppedUrl = applyCloudinaryCrop(cropTarget.src, transform);
      setExistingImages((current) =>
        current.map((url) => url === currentUrl ? croppedUrl : url)
      );
      setImageColourByPhotoId((current) => {
        const next = { ...current };
        next[`existing:${croppedUrl}`] = next[cropTarget.id] || "";
        delete next[cropTarget.id];
        return next;
      });
      setPhotoOrder((current) =>
        current.map((id) => id === cropTarget.id ? `existing:${croppedUrl}` : id)
      );
    } else {
      const imageId = cropTarget.id.slice("new:".length);
      setSelectedImages((current) =>
        current.map((image) => image.id === imageId
          ? { ...image, cropTransform: transform, cropPosition: { x: cropX, y: cropY, zoom: cropZoom } }
          : image)
      );
    }

    setCropTarget(null);
    setMessage("");
  }

  function updateVariant(
    id: number,
    field: keyof Omit<Variant, "id">,
    value: string
  ) {
    setVariants((current) =>
      current.map((variant) =>
        variant.id === id
          ? { ...variant, [field]: value }
          : variant
      )
    );
  }

  function generateVariants() {
    const sizes = [
      ...new Set(
        sizesInput
          .split(",")
          .map((size) => size.trim())
          .filter(Boolean)
      ),
    ];

    const colours = [
      ...new Set(
        coloursInput
          .split(",")
          .map((colour) => colour.trim())
          .filter(Boolean)
      ),
    ];

    if (!sizes.length || !colours.length) {
      setMessage("Enter at least one size and one colour.");
      return;
    }

    const combinations = sizes.flatMap((size) =>
      colours.map((colour) => {
        const existing = variants.find(
          (variant) =>
            variant.size.toLowerCase() === size.toLowerCase() &&
            variant.colour.toLowerCase() === colour.toLowerCase()
        );

        return existing
          ? {
              ...existing,
              size,
              colour,
            }
          : {
              ...makeVariant(0),
              size,
              colour,
            };
      })
    );

    const updatedVariants = combinations.map((variant, index) => ({
      ...variant,
      id: index + 1,
    }));

    setVariants(updatedVariants);
    setSelectedVariantIds([]);
    setMessage("");
  }

  async function savePhotoColourLinks() {
    if (!initialProduct?.id) return;

    const originalPhotoOrder = initialProduct.images.map((url) => `existing:${url}`);
    const photoListUnchanged =
      selectedImages.length === 0 &&
      existingImages.length === initialProduct.images.length &&
      photoOrder.length === originalPhotoOrder.length &&
      photoOrder.every((photoId, index) => photoId === originalPhotoOrder[index]);

    if (!photoListUnchanged) {
      setPhotoLinksMessage("Save photo colour links separately before adding, removing, cropping or rearranging photos. This action only updates the links.");
      return;
    }

    setSavingPhotoLinks(true);
    setPhotoLinksMessage("");

    try {
      const imageColours = initialProduct.images.map(
        (url) => imageColourByPhotoId[`existing:${url}`] || ""
      );
      const response = await fetch(`/api/admin/products/${initialProduct.id}/image-colours`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageColours }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save photo colour links.");
      setPhotoLinksMessage("Photo colour links saved. Your existing product variations were not changed.");
      router.refresh();
    } catch (error) {
      setPhotoLinksMessage(error instanceof Error ? error.message : "Could not save photo colour links.");
    } finally {
      setSavingPhotoLinks(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const saveAsDraft = submitter?.value === "draft";
    setMessage("");

    if (!title.trim() || !slug.trim() || !description.trim()) {
      setMessage("Please complete the product name, slug and description.");
      return;
    }

    if (variants.length === 0) {
      setMessage("Please generate at least one product variant.");
      return;
    }

    for (const variant of variants) {
      if (
        !variant.price ||
        !variant.stock ||
        !Number.isFinite(Number(variant.price)) ||
        Number(variant.price) <= 0 ||
        !Number.isInteger(Number(variant.stock)) ||
        Number(variant.stock) < 0
      ) {
        setMessage("Please check every variant's price and stock quantity.");
        return;
      }
    }

    setSaving(true);

    try {
      const form = new FormData();

      if (initialProduct?.id) {
        form.append("id", initialProduct.id);
      }

      form.append("title", title.trim());
      form.append("slug", slug.trim());
      form.append("category", category);
      form.append("description", description.trim());
      form.append("featured", String(featured));
      form.append("active", String(saveAsDraft ? false : active));

      const orderedNewImages = photoOrder
        .filter((photoId) => photoId.startsWith("new:"))
        .map((photoId) => selectedImages.find((image) => `new:${image.id}` === photoId))
        .filter((image): image is SelectedImage => Boolean(image));
      const orderedExistingImages = photoOrder
        .filter((photoId) => photoId.startsWith("existing:"))
        .map((photoId) => photoId.slice("existing:".length))
        .filter((url) => existingImages.includes(url));

      const unfinishedImages = orderedNewImages.filter((image) => image.uploadStatus !== "uploaded" || !image.uploadedUrl);
      if (unfinishedImages.length) {
        throw new Error(`${unfinishedImages.length} photo(s) are still uploading or failed. Wait for uploads to finish or retry failed photos before saving.`);
      }

      orderedExistingImages.forEach((url) => form.append("existingImages", url));
      const uploadedUrlsByPhotoId = new Map<string, string>();
      for (const image of orderedNewImages) {
        const uploadedUrl = applyCloudinaryCrop(image.uploadedUrl!, image.cropTransform);
        uploadedUrlsByPhotoId.set(`new:${image.id}`, uploadedUrl);
        form.append("uploadedImageUrls", uploadedUrl);
      }

      for (const photoId of photoOrder) {
        if (photoId.startsWith("existing:")) {
          form.append("orderedImageUrls", photoId.slice("existing:".length));
          form.append("orderedImageColours", imageColourByPhotoId[photoId] || "");
        } else {
          const uploadedUrl = uploadedUrlsByPhotoId.get(photoId);
          if (uploadedUrl) {
            form.append("orderedImageUrls", uploadedUrl);
            form.append("orderedImageColours", imageColourByPhotoId[photoId] || "");
          }
        }
      }

      variants.forEach((variant) => {
        form.append("variantSize", variant.size);
        form.append("variantColour", variant.colour);
        form.append("variantDelivery", variant.delivery);
        form.append("variantPrice", variant.price);
        form.append("variantStock", variant.stock);
      });

      const response = await fetch("/api/admin/products", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Could not save the product.");
        return;
      }

      router.push(
        isEditing
          ? "/admin/products?updated=1"
          : "/admin/products?created=1"
      );

      router.refresh();
    } catch (error) {
      console.error("PRODUCT FORM ERROR:", error);
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={saveProduct}
      style={{
        display: "grid",
        gap: "24px",
        maxWidth: "750px",
        marginTop: "30px",
      }}
    >
      <label style={labelStyle}>
        Product name
        <input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (!isEditing) {
              setSlug(makeSlug(event.target.value));
            }
          }}
          style={fieldStyle}
          placeholder="e.g. District Oversized Hoodie"
          required
        />
      </label>

      <label style={labelStyle}>
        Product URL slug
        <input
          value={slug}
          onChange={(event) => setSlug(makeSlug(event.target.value))}
          style={fieldStyle}
          placeholder="district-oversized-hoodie"
          required
        />
      </label>

      <label style={labelStyle}>
        Category
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          style={fieldStyle}
          required
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label style={labelStyle}>
        Product description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          style={fieldStyle}
          rows={5}
          placeholder="Describe your product..."
          required
        />
      </label>

      <section style={{ display: "grid", gap: "14px" }}>
        <h2 style={{ margin: 0 }}>PRODUCT PHOTOS</h2>

        <p className="muted">
          Choose photos from your phone gallery or Files. You can select
          multiple photos.
        </p>

        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          multiple
          onChange={chooseImages}
          style={fieldStyle}
        />

        <div
          onDragEnter={handleImageDragOver}
          onDragOver={handleImageDragOver}
          onDragLeave={(event) => {
            event.preventDefault();
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsDraggingImages(false);
            }
          }}
          onDrop={handleImageDrop}
          role="region"
          aria-label="Drop product photos here"
          style={{
            border: isDraggingImages ? "3px dashed #111" : "2px dashed #999",
            background: isDraggingImages ? "#eeeeee" : "#fafafa",
            color: "#111",
            padding: "30px 18px",
            textAlign: "center",
            cursor: "copy",
            display: "grid",
            gap: "8px",
          }}
        >
          <strong>DROP FILES IN HERE</strong>
          <span>Drag pictures from Downloads on your Mac and drop them inside this box.</span>
          <span className="muted">Photos start uploading automatically as soon as they are prepared. Save the product after uploads finish.</span>
        </div>

        <p className="muted">
          {existingImages.length + selectedImages.length} photos selected
        </p>

        {photoOrder.length > 0 && (
          <>
            <strong>PRODUCT PHOTO ORDER</strong>
            <p className="muted" style={{ margin: 0 }}>
              Drag photos to rearrange them. The first photo is the main product image. Use CROP to frame each photo, and assign an existing colour to link that photo to the colour option.
            </p>
            {isEditing && (
              <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #aaa" }}>
                <button
                  type="button"
                  onClick={savePhotoColourLinks}
                  disabled={savingPhotoLinks || selectedImages.length > 0 || photoOrder.length !== (initialProduct?.images.length || 0) || photoOrder.some((photoId, index) => photoId !== `existing:${initialProduct?.images[index]}`)}
                  style={{ padding: "12px", fontWeight: 700 }}
                >
                  {savingPhotoLinks ? "SAVING PHOTO LINKS..." : "SAVE PHOTO COLOUR LINKS ONLY"}
                </button>
                <span className="muted">This saves only the photo-to-colour links. It does not create, edit or regenerate any product variations. To use this separate save, leave the photo order and photo files unchanged.</span>
                {photoLinksMessage && <p role="status" style={{ margin: 0, fontWeight: 600 }}>{photoLinksMessage}</p>}
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              {photoOrder.map((photoId, index) => {
                const isExisting = photoId.startsWith("existing:");
                const existingUrl = isExisting ? photoId.slice("existing:".length) : "";
                const selected = isExisting ? null : selectedImages.find((image) => `new:${image.id}` === photoId);
                const src = isExisting ? existingUrl : selected?.preview;
                if (!src) return null;
                return (
                  <div
                    key={photoId}
                    draggable
                    onDragStart={() => setDraggedPhotoId(photoId)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      movePhoto(photoId);
                    }}
                    onDragEnd={() => setDraggedPhotoId(null)}
                    style={{
                      border: draggedPhotoId === photoId ? "2px dashed #111" : "1px solid #aaa",
                      padding: "8px",
                      display: "grid",
                      gap: "6px",
                      background: "#fff",
                    }}
                  >
                    <img
                      src={src}
                      alt={`Product photo ${index + 1}`}
                      style={{
                        width: "100%",
                        height: "160px",
                        objectFit: "cover",
                        objectPosition: selected?.cropPosition
                          ? `${selected.cropPosition.x}% ${selected.cropPosition.y}%`
                          : "center",
                        transform: selected?.cropPosition ? `scale(${selected.cropPosition.zoom})` : undefined,
                      }}
                    />
                    <strong>{index === 0 ? "MAIN PHOTO" : `PHOTO ${index + 1}`}</strong>
                    {selected && (
                      <small role="status" style={{ color: selected.uploadStatus === "uploaded" ? "#16723b" : selected.uploadStatus === "failed" ? "#b42318" : "#555", fontWeight: 700 }}>
                        {selected.uploadStatus === "uploaded" ? "UPLOADED" : selected.uploadStatus === "failed" ? `UPLOAD FAILED: ${selected.uploadError || "Try again"}` : "UPLOADING..."}
                      </small>
                    )}
                    <label style={{ display: "grid", gap: "5px", fontSize: "13px", fontWeight: 600 }}>
                      PHOTO COLOUR
                      <select
                        value={imageColourByPhotoId[photoId] || ""}
                        onChange={(event) => setImageColourByPhotoId((current) => ({ ...current, [photoId]: event.target.value }))}
                        style={{ ...fieldStyle, padding: "10px", fontSize: "14px" }}
                      >
                        <option value="">No colour (general photo)</option>
                        {(isEditing ? Array.from(new Set((initialProduct?.variants ?? []).map((variant) => variant.colour).filter((colour): colour is string => typeof colour === "string" && colour.length > 0))) : Array.from(new Set(coloursInput.split(",").map((colour) => colour.trim()).filter(Boolean)))).map((colour) => (
                          <option key={colour} value={colour}>{colour}</option>
                        ))}
                      </select>
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => movePhotoByStep(photoId, -1)}
                        style={{ padding: "9px" }}
                      >
                        MOVE LEFT
                      </button>
                      <button
                        type="button"
                        disabled={index === photoOrder.length - 1}
                        onClick={() => movePhotoByStep(photoId, 1)}
                        style={{ padding: "9px" }}
                      >
                        MOVE RIGHT
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCropEditor({
                        id: photoId,
                        src,
                        kind: isExisting ? "existing" : "new",
                      })}
                      style={{ width: "100%", padding: "10px" }}
                    >
                      CROP PHOTO
                    </button>
                    {selected?.uploadStatus === "failed" && (
                      <button type="button" onClick={() => uploadPreparedImages([selected])} style={{ width: "100%", padding: "10px" }}>
                        RETRY UPLOAD
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => isExisting ? removeExistingImage(existingUrl) : selected && removeSelectedImage(selected.id)}
                      style={{ width: "100%", padding: "10px" }}
                    >
                      REMOVE PHOTO
                    </button>
                    <small className="muted">Drag this photo to change its position.</small>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {cropTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Crop product photo"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(0,0,0,0.75)",
              display: "grid",
              placeItems: "center",
              padding: "18px",
            }}
          >
            <div style={{ width: "100%", maxWidth: "480px", maxHeight: "90vh", overflowY: "auto", background: "#fff", color: "#111", padding: "18px", display: "grid", gap: "14px" }}>
              <h3 style={{ margin: 0 }}>CROP PHOTO</h3>
              <div style={{ width: "100%", aspectRatio: "1", overflow: "hidden", background: "#eee" }}>
                <img
                  src={cropTarget.src}
                  alt="Crop preview"
                  onLoad={(event) => setCropDimensions({
                    width: event.currentTarget.naturalWidth,
                    height: event.currentTarget.naturalHeight,
                  })}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: `${cropX}% ${cropY}%`,
                    transform: `scale(${cropZoom})`,
                  }}
                />
              </div>
              <label style={labelStyle}>
                Zoom
                <input type="range" min="1" max="3" step="0.05" value={cropZoom} onChange={(event) => setCropZoom(Number(event.target.value))} />
              </label>
              <label style={labelStyle}>
                Move left / right
                <input type="range" min="0" max="100" value={cropX} onChange={(event) => setCropX(Number(event.target.value))} />
              </label>
              <label style={labelStyle}>
                Move up / down
                <input type="range" min="0" max="100" value={cropY} onChange={(event) => setCropY(Number(event.target.value))} />
              </label>
              <p className="muted" style={{ margin: 0 }}>Square crop. The original photo is kept; this only changes how it is framed in the shop.</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button type="button" onClick={() => setCropTarget(null)} style={{ padding: "13px" }}>CANCEL</button>
                <button type="button" disabled={!cropDimensions} onClick={savePhotoCrop} style={{ padding: "13px", background: "#111", color: "#fff" }}>SAVE CROP</button>
              </div>
            </div>
          </div>
        )}

      </section>

      <section style={{ display: "grid", gap: "16px" }}>
        <h2 style={{ margin: 0 }}>PRODUCT VARIANTS</h2>

        <p className="muted">
          Enter your sizes and colours separated by commas. Generate the
          combinations, then set the price, stock and delivery region for
          each one.
        </p>

        <label style={labelStyle}>
          Sizes (separate with commas)
          <input
            value={sizesInput}
            onChange={(event) => setSizesInput(event.target.value)}
            style={fieldStyle}
            placeholder="Small, Medium, Large, XL"
          />
        </label>

        <label style={labelStyle}>
          Colours (separate with commas)
          <input
            value={coloursInput}
            onChange={(event) => setColoursInput(event.target.value)}
            style={fieldStyle}
            placeholder="Black, White, Grey"
          />
        </label>

        <button
          type="button"
          onClick={generateVariants}
          style={{ padding: "15px" }}
        >
          GENERATE SIZE AND COLOUR COMBINATIONS
        </button>

        <p className="muted">
          {variants.length} variant combinations
        </p>

        <button
          type="button"
          onClick={() => setBulkEditOpen((open) => !open)}
          style={{ padding: "13px", fontWeight: 700 }}
        >
          {bulkEditOpen ? "CLOSE BULK EDIT" : "BULK EDIT"}
        </button>

        {bulkEditOpen && (
          <div
            style={{
              border: "1px solid #777",
              padding: "16px",
              display: "grid",
              gap: "14px",
              background: "#f5f5f5",
            }}
          >
            <strong>BULK EDIT SELECTED VARIANTS</strong>
            <p className="muted" style={{ margin: 0 }}>
              Select the variants to change, then fill in only the fields you
              want to update. Leave a field blank to keep its current values.
            </p>
            <button
              type="button"
              onClick={() =>
                setSelectedVariantIds(variants.map((variant) => variant.id))
              }
              style={{ padding: "12px" }}
            >
              SELECT ALL
            </button>
            <p style={{ margin: 0 }}>
              {selectedVariantIds.length} of {variants.length} selected
            </p>
            <label style={labelStyle}>
              Set price for selected (£)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={bulkPrice}
                onChange={(event) => setBulkPrice(event.target.value)}
                style={fieldStyle}
                placeholder="Leave blank to keep current prices"
              />
            </label>
            <label style={labelStyle}>
              Set stock for selected
              <input
                type="number"
                min="0"
                step="1"
                value={bulkStock}
                onChange={(event) => setBulkStock(event.target.value)}
                style={fieldStyle}
                placeholder="Leave blank to keep current stock"
              />
            </label>
            <label style={labelStyle}>
              Set delivery region for selected
              <select
                value={bulkDelivery}
                onChange={(event) => setBulkDelivery(event.target.value)}
                style={fieldStyle}
              >
                <option value="">Leave delivery region unchanged</option>
                <option value="UK">UK</option>
                <option value="CHINA">China</option>
              </select>
            </label>
            <button
              type="button"
              disabled={
                selectedVariantIds.length === 0 ||
                (!bulkPrice.trim() && !bulkStock.trim() && !bulkDelivery)
              }
              onClick={() => {
                if (
                  bulkPrice.trim() &&
                  (!Number.isFinite(Number(bulkPrice)) ||
                    Number(bulkPrice) <= 0)
                ) {
                  setMessage("Enter a valid bulk price greater than £0.");
                  return;
                }
                if (
                  bulkStock.trim() &&
                  (!Number.isInteger(Number(bulkStock)) ||
                    Number(bulkStock) < 0)
                ) {
                  setMessage("Enter a valid bulk stock number (0 or more).");
                  return;
                }
                setVariants((current) =>
                  current.map((variant) =>
                    selectedVariantIds.includes(variant.id)
                      ? {
                          ...variant,
                          ...(bulkPrice.trim() ? { price: bulkPrice } : {}),
                          ...(bulkStock.trim() ? { stock: bulkStock } : {}),
                          ...(bulkDelivery ? { delivery: bulkDelivery } : {}),
                        }
                      : variant
                  )
                );
                setBulkPrice("");
                setBulkStock("");
                setBulkDelivery("");
                setMessage("");
                setBulkEditOpen(false);
              }}
              style={{
                padding: "14px",
                background: "#111",
                color: "#fff",
                border: 0,
                fontWeight: 700,
              }}
            >
              APPLY TO SELECTED VARIANTS
            </button>
          </div>
        )}

        {variants.map((variant, index) => (
          <div
            key={variant.id}
            style={{
              border: "1px solid #777",
              padding: "18px",
              display: "grid",
              gap: "14px",
            }}
          >
            <label
              style={{ display: "flex", gap: "10px", alignItems: "center" }}
            >
              <input
                type="checkbox"
                checked={selectedVariantIds.includes(variant.id)}
                onChange={(event) =>
                  setSelectedVariantIds((current) =>
                    event.target.checked
                      ? [...current, variant.id]
                      : current.filter((id) => id !== variant.id)
                  )
                }
              />
              <strong>
                VARIANT {index + 1}: {variant.colour} / {variant.size}
              </strong>
            </label>

            <label style={labelStyle}>
              Delivery region
              <select
                value={variant.delivery}
                onChange={(event) =>
                  updateVariant(variant.id, "delivery", event.target.value)
                }
                style={fieldStyle}
              >
                <option value="UK">UK</option>
                <option value="CHINA">China</option>
              </select>
            </label>

            <label style={labelStyle}>
              Price (£)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={variant.price}
                onChange={(event) =>
                  updateVariant(variant.id, "price", event.target.value)
                }
                style={fieldStyle}
                required
              />
            </label>

            <label style={labelStyle}>
              Stock quantity
              <input
                type="number"
                min="0"
                step="1"
                value={variant.stock}
                onChange={(event) =>
                  updateVariant(variant.id, "stock", event.target.value)
                }
                style={fieldStyle}
                required
              />
            </label>
          </div>
        ))}
      </section>

      <label style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <input
          type="checkbox"
          checked={featured}
          onChange={(event) => setFeatured(event.target.checked)}
        />
        Feature this product on the homepage
      </label>

      <label style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <input
          type="checkbox"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
        Published / visible in the shop
      </label>

      {message && (
        <p role="alert" style={{ color: "#c62828", fontWeight: "bold" }}>
          {message}
        </p>
      )}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button type="submit" name="saveMode" value="draft" disabled={saving || selectedImages.some((image) => image.uploadStatus === "uploading")} style={{ padding: "19px", background: "transparent", color: "inherit", border: "1px solid currentColor", fontWeight: "bold", letterSpacing: "1px", fontSize: "16px" }}>
          SAVE AS DRAFT
        </button>
        <button type="submit" name="saveMode" value="publish" disabled={saving || selectedImages.some((image) => image.uploadStatus === "uploading")} style={{ padding: "19px", background: "#111", color: "#fff", border: 0, fontWeight: "bold", letterSpacing: "1px", fontSize: "16px" }}>
          {selectedImages.some((image) => image.uploadStatus === "uploading") ? "UPLOADING PHOTOS..." : saving ? "SAVING PRODUCT..." : isEditing ? "UPDATE PRODUCT" : "SAVE & PUBLISH"}
        </button>
      </div>
    </form>
  );
}

