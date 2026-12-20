import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    }

    const form = await request.formData();
    const image = form.get("image");

    if (!(image instanceof File) || image.size === 0) {
      return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }

    if (!image.type.startsWith("image/") || image.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Each prepared image must be smaller than 4MB." },
        { status: 400 }
      );
    }

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return NextResponse.json(
        { error: "Cloudinary settings are missing. Check your Vercel environment variables." },
        { status: 500 }
      );
    }

    const buffer = Buffer.from(await image.arrayBuffer());
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: "drip-district/products", resource_type: "image" },
        (error, uploaded) => {
          if (error) return reject(error);
          if (!uploaded?.secure_url) return reject(new Error("Cloudinary did not return an image URL."));
          resolve({ secure_url: uploaded.secure_url });
        }
      ).end(buffer);
    });

    return NextResponse.json({ url: result.secure_url });
  } catch (error) {
    console.error("PRODUCT IMAGE UPLOAD ERROR:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not upload image." },
      { status: 500 }
    );
  }
}
