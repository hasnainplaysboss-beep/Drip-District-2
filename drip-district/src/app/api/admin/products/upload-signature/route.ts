import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary settings are missing. Check your Vercel environment variables." },
        { status: 500 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "drip-district/products";
    const signature = cloudinary.utils.api_sign_request(
      { folder, timestamp },
      apiSecret
    );

    return NextResponse.json(
      { cloudName, apiKey, timestamp, folder, signature },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("PRODUCT IMAGE SIGNATURE ERROR:", error);
    return NextResponse.json(
      { error: "Could not prepare secure image uploads." },
      { status: 500 }
    );
  }
}
