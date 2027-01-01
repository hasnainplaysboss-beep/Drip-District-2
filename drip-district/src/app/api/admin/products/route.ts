

import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const allowedCategories = [
  "Mens Clothing",
  "Womens Clothing",
  "Electronics",
  "Mens Accessories",
  "Womens Accessories",
  "Mens Footwear",
  "Womens Footwear",
  "UK",
];

type ProductVariantInput = {
  size: string | null;
  colour: string | null;
  deliveryRegion: "UK" | "CHINA";
  pricePence: number;
  stock: number;
};

async function uploadImage(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "drip-district/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }

          if (!result?.secure_url) {
            reject(new Error("Cloudinary did not return an image URL."));
            return;
          }

          resolve(result.secure_url);
        }
      )
      .end(buffer);
  });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 401 }
      );
    }

    const form = await request.formData();

    const id = String(form.get("id") || "").trim();
    const title = String(form.get("title") || "").trim();
    const slug = slugify(String(form.get("slug") || title));
    const category = String(form.get("category") || "").trim();
    const description = String(form.get("description") || "").trim();

    if (
      !title ||
      !slug ||
      !allowedCategories.includes(category) ||
      !description
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete the product name, slug, category and description.",
        },
        { status: 400 }
      );
    }

    const existingProduct = id
      ? await prisma.product.findUnique({ where: { id } })
      : null;

    if (id && !existingProduct) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const slugOwner = await prisma.product.findUnique({
      where: { slug },
    });

    if (slugOwner && slugOwner.id !== id) {
      return NextResponse.json(
        { error: "That product URL slug is already in use." },
        { status: 409 }
      );
    }

    const sizes = form.getAll("variantSize").map(String);
    const colours = form.getAll("variantColour").map(String);
    const deliveries = form.getAll("variantDelivery").map(String);
    const prices = form.getAll("variantPrice").map(String);
    const stocks = form.getAll("variantStock").map(String);

    const count = sizes.length;

    if (
      count === 0 ||
      colours.length !== count ||
      deliveries.length !== count ||
      prices.length !== count ||
      stocks.length !== count
    ) {
      return NextResponse.json(
        { error: "Please add at least one complete product variant." },
        { status: 400 }
      );
    }

    const variants: ProductVariantInput[] = [];

    for (let i = 0; i < count; i++) {
      const price = Number(prices[i]);
      const stock = Number(stocks[i]);
      const delivery = deliveries[i];

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(stock) ||
        stock < 0 ||
        !["UK", "CHINA"].includes(delivery)
      ) {
        return NextResponse.json(
          {
            error:
              "Check your variant prices, stock and delivery regions.",
          },
          { status: 400 }
        );
      }

      variants.push({
        size: sizes[i].trim() || null,
        colour: colours[i].trim() || null,
        deliveryRegion: delivery as "UK" | "CHINA",
        pricePence: Math.round(price * 100),
        stock,
      });
    }

    const existingImages = form.getAll("existingImages").map(String);
    const cloudinaryPrefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;

    const isKeptProductImage = (url: string) => {
      if (!existingProduct || !url.startsWith(cloudinaryPrefix)) return false;
      const marker = "/image/upload/";
      const submittedPath = url.slice(url.indexOf(marker) + marker.length);
      return existingProduct.images.some((originalUrl) => {
        const originalIndex = originalUrl.indexOf(marker);
        if (originalIndex < 0) return false;
        const originalPath = originalUrl.slice(originalIndex + marker.length);
        return submittedPath.endsWith(originalPath);
      });
    };

    const keptImages = existingImages.filter(isKeptProductImage);
    if (keptImages.length !== existingImages.length) {
      return NextResponse.json(
        { error: "One or more existing product photos are invalid. Please refresh and try again." },
        { status: 400 }
      );
    }

    const uploadedImageUrls = form.getAll("uploadedImageUrls").map(String);
    const validUploadedUrls = uploadedImageUrls.filter(
      (url) =>
        url.startsWith(cloudinaryPrefix) &&
        url.includes("/drip-district/products/")
    );

    if (validUploadedUrls.length !== uploadedImageUrls.length) {
      return NextResponse.json(
        { error: "One or more uploaded product photos are invalid. Please try again." },
        { status: 400 }
      );
    }

    const orderedImageUrls = form.getAll("orderedImageUrls").map(String);
    const allowedImageUrls = new Set([...keptImages, ...validUploadedUrls]);
    const images = orderedImageUrls.length
      ? orderedImageUrls.filter((url) => allowedImageUrls.has(url))
      : [...keptImages, ...validUploadedUrls];

    if (
      images.length !== (orderedImageUrls.length || keptImages.length + validUploadedUrls.length)
    ) {
      return NextResponse.json(
        { error: "The product photo order is invalid. Please check your photos and try again." },
        { status: 400 }
      );
    }

    const uniqueSizes = [
      ...new Set(
        variants.map((variant) => variant.size).filter(Boolean)
      ),
    ] as string[];

    const uniqueColours = [
      ...new Set(
        variants.map((variant) => variant.colour).filter(Boolean)
      ),
    ] as string[];

    const orderedImageColours = form.getAll("orderedImageColours").map(String);
    if (orderedImageColours.length !== images.length) {
      return NextResponse.json(
        { error: "Each product photo needs a matching colour selection. Please check the photo settings and save again." },
        { status: 400 }
      );
    }

    const imageColours = orderedImageColours.map((colour) => colour.trim());
    const allowedColours = new Set(uniqueColours.map((colour) => colour.toLowerCase()));
    if (imageColours.some((colour) => colour && !allowedColours.has(colour.toLowerCase()))) {
      return NextResponse.json(
        { error: "A photo is assigned to a colour that is not in this product's variants. Update the product colours and try again." },
        { status: 400 }
      );
    }

    const productData = {
      title,
      slug,
      category,
      description,
      images,
      imageColours,
      sizes: uniqueSizes,
      colours: uniqueColours,
      featured: form.get("featured") === "true",
      active: form.get("active") === "true",
    };

    const product = await prisma.$transaction(async (tx) => {
      let savedProduct;

      if (existingProduct) {
        savedProduct = await tx.product.update({
          where: { id },
          data: productData,
        });
      } else {
        savedProduct = await tx.product.create({
          data: productData,
        });
      }

      const savedVariants = await tx.productVariant.findMany({
        where: { productId: savedProduct.id },
      });

      for (const incoming of variants) {
        const matchingVariant = savedVariants.find(
          (old) =>
            old.size === incoming.size &&
            old.colour === incoming.colour &&
            old.deliveryRegion === incoming.deliveryRegion
        );

        if (matchingVariant) {
          await tx.productVariant.update({
            where: { id: matchingVariant.id },
            data: {
              pricePence: incoming.pricePence,
              stock: incoming.stock,
              active: true,
            },
          });
        } else {
          await tx.productVariant.create({
            data: {
              productId: savedProduct.id,
              ...incoming,
            },
          });
        }
      }

      return savedProduct.id;
    }, {
      // Saving products can involve many variant writes; the default 5s
      // interactive transaction limit is too short for larger variant sets.
      maxWait: 10_000,
      timeout: 20_000,
    });

    // Fetch the full product after commit so this read cannot run against an
    // interactive transaction that has already expired.
    const savedProduct = await prisma.product.findUnique({
      where: { id: product },
      include: { variants: true },
    });

    return NextResponse.json({
      success: true,
      product: savedProduct,
    });
  } catch (error) {
    console.error("PRODUCT SAVE ERROR:", error);

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Unknown server error.";

    return NextResponse.json(
      {
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "").trim();

    if (!id) {
      return NextResponse.json(
        { error: "Product ID is required." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PRODUCT DELETE ERROR:", error);

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Unknown server error.";

    return NextResponse.json(
      {
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
