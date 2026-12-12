
import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCustomerSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to update your details." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const fields = [
      "name",
      "phone",
      "address1",
      "address2",
      "city",
      "county",
      "postcode",
      "country",
    ] as const;

    const values: Record<string, string | null> = {};

    for (const field of fields) {
      if (body[field] !== undefined) {
        if (typeof body[field] !== "string") {
          return NextResponse.json(
            { error: `Invalid ${field} value.` },
            { status: 400 }
          );
        }

        const value = body[field].trim();

        if (value.length > 200) {
          return NextResponse.json(
            { error: `${field} is too long.` },
            { status: 400 }
          );
        }

        values[field] = value || null;
      }
    }

    if (Object.keys(values).length === 0) {
      return NextResponse.json(
        { error: "No details were provided." },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: values,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address1: true,
        address2: true,
        city: true,
        county: true,
        postcode: true,
        country: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Your account details have been saved.",
      user: updatedUser,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your details. Please try again." },
      { status: 500 }
    );
  }
}
