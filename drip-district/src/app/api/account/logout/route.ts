
import { NextResponse } from "next/server";
import { destroyCustomerSession } from "@/lib/customer-auth";

export async function POST() {
  try {
    await destroyCustomerSession();

    return NextResponse.json({
      success: true,
      message: "You have been signed out.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign out. Please try again." },
      { status: 500 }
    );
  }
}
