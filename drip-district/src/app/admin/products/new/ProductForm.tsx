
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
  file: File;
  preview: string;
};

const categories = [
  "Mens Clothing",
  "Womens Clothing",
  "Electronics",
  "Mens Accessories",
  "Womens Accessories",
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
  let width = 0;
  let height = 0;
  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    try {
      bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
    } catch {
      // Safari and some JPEG variants need the HTML image decoder instead.
      objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error(`Could not read "${file.name}". Try exporting it as a standard JPG or PNG.`));
      });
      width = image.naturalWidth;
      height = image.naturalHeight;
      const maxDimension = 1800;
      const scale = Math.min(1, maxDimension / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }

    if (bitmap) {
      const maxDimension = 1800;
      const scale = Math.min(1, maxDimension / Math.max(width, height));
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

  // Keep a clean source copy so each retry can reduce dimensions as well as quality.
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = canvas.width;
  sourceCanvas.height = canvas.height;
  const sourceContext = sourceCanvas.getContext("2d");
  if (!sourceContext) throw new Error("Your browser could not prepare this image.");
  sourceContext.drawImage(canvas, 0, 0);

  let blob: Blob | null = null;
  const qualities = [0.82, 0.74, 0.66, 0.58, 0.50, 0.42, 0.34, 0.26, 0.20];
  for (let attempt = 0; attempt < qualities.length; attempt++) {
    const scale = Math.max(0.4, 1 - attempt * 0.075);
    canvas.width = Math.max(1, Math.round(sourceCanvas.width * scale));
    canvas.height = Math.max(1, Math.round(sourceCanvas.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this image.");
    context.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);

    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", qualities[attempt])
    );
    // Leave a little headroom below the server's 4MB upload limit.
    if (blob && blob.size <= 3.5 * 1024 * 1024) break;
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
  const [message, setMessage] = useState("");
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [selectedVariantIds, setSelectedVariantIds] = useState<number[]>([]);
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const [bulkDelivery, setBulkDelivery] = useState("");

  const isEditing = Boolean(initialProduct);

  async function processImageFiles(files: File[]) {
    if (!files.length) return;

    const remainingSlots = 8 - existingImages.length - selectedImages.length;
    if (files.length > remainingSlots) {
      setMessage("You can add a maximum of 8 images per product.");
      return;
    }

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
      const newImages = await Promise.all(files.map(async (originalFile) => {
        const file = await compressImage(originalFile);
        return new Promise<SelectedImage>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ file, preview: String(reader.result) });
          reader.onerror = () => reject(new Error("Could not preview image."));
          reader.readAsDataURL(file);
        });
      }));
      setSelectedImages((current) => [...current, ...newImages]);
      setMessage("");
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

  function removeExistingImage(index: number) {
    setExistingImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index)
    );
  }

  function removeSelectedImage(index: number) {
    setSelectedImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index)
    );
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

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!title.trim() || !slug.trim() || !description.trim()) {
      setMessage("Please complete the product name, slug and description.");
      return;
    }

    if (existingImages.length + selectedImages.length > 8) {
      setMessage("A product can have a maximum of 8 images.");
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
      form.append("active", String(active));

      existingImages.forEach((url) => {
        form.append("existingImages", url);
      });

      for (let index = 0; index < selectedImages.length; index++) {
        const image = selectedImages[index];
        setMessage(`Uploading photo ${index + 1} of ${selectedImages.length}...`);

        const imageForm = new FormData();
        imageForm.append("image", image.file);

        const uploadResponse = await fetch("/api/admin/products/upload-image", {
          method: "POST",
          body: imageForm,
        });
        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.url) {
          throw new Error(uploadResult.error || `Could not upload photo ${index + 1}.`);
        }

        form.append("uploadedImageUrls", uploadResult.url);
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
          <span className="muted">Up to 8 product photos. Images are added to this product when you save.</span>
        </div>

        <p className="muted">
          {existingImages.length + selectedImages.length} of 8 photos selected
        </p>

        {existingImages.length > 0 && (
          <>
            <strong>EXISTING PHOTOS</strong>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              {existingImages.map((url, index) => (
                <div key={url}>
                  <img
                    src={url}
                    alt={`Existing product photo ${index + 1}`}
                    style={{
                      width: "100%",
                      height: "160px",
                      objectFit: "cover",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(index)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "5px",
                    }}
                  >
                    REMOVE PHOTO
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {selectedImages.length > 0 && (
          <>
            <strong>NEW PHOTOS</strong>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              {selectedImages.map((image, index) => (
                <div key={`${image.file.name}-${index}`}>
                  <img
                    src={image.preview}
                    alt={`New product photo ${index + 1}`}
                    style={{
                      width: "100%",
                      height: "160px",
                      objectFit: "cover",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeSelectedImage(index)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "5px",
                    }}
                  >
                    REMOVE PHOTO
                  </button>
                </div>
              ))}
            </div>
          </>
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

      <button
        type="submit"
        disabled={saving}
        style={{
          padding: "19px",
          background: "#111",
          color: "#fff",
          border: 0,
          fontWeight: "bold",
          letterSpacing: "1px",
          fontSize: "16px",
          opacity: saving ? 0.6 : 1,
        }}
      >
        {saving
          ? "SAVING PRODUCT..."
          : isEditing
            ? "UPDATE PRODUCT"
            : "SAVE PRODUCT"}
      </button>
    </form>
  );
}

