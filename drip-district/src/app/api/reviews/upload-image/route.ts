import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });

export async function POST(request: Request) {
  try {
    const customer = await getCustomerSession();
    if (!customer) return NextResponse.json({ error: "Sign in before uploading review photos." }, { status: 401 });
    const form = await request.formData();
    const image = form.get("image");
    const productId = String(form.get("productId") || "");
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { title: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const deliveredOrder = await prisma.order.findFirst({ where: { userId: customer.id, status: "DELIVERED", items: { some: { productTitle: product.title } } }, select: { id: true } });
    if (!deliveredOrder) return NextResponse.json({ error: "Only customers who have received this product can upload review photos." }, { status: 403 });
    if (!(image instanceof File) || !image.type.startsWith("image/") || image.size === 0 || image.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Choose an image smaller than 4MB." }, { status: 400 });
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return NextResponse.json({ error: "Photo uploads are not configured yet." }, { status: 503 });
    const buffer = Buffer.from(await image.arrayBuffer());
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder: "drip-district/reviews", resource_type: "image" }, (error, uploaded) => {
        if (error) return reject(error);
        if (!uploaded?.secure_url) return reject(new Error("Image upload failed."));
        resolve({ secure_url: uploaded.secure_url });
      }).end(buffer);
    });
    return NextResponse.json({ url: result.secure_url });
  } catch (error) {
    console.error("REVIEW IMAGE UPLOAD ERROR:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to upload photo." }, { status: 500 });
  }
}
