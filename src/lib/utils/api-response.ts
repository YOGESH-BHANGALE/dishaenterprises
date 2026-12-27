import { NextResponse } from "next/server";
import { AuthError } from "@/services/auth.service";
import { EnquiryValidationError } from "@/services/enquiry.service";
import { RateLimitError } from "@/controllers/enquiry.controller";
import { StorageValidationError } from "@/services/storage.service";

export function handleApiError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  if (error instanceof RateLimitError) {
    return NextResponse.json(
      { error: error.message },
      {
        status: 429,
        headers: { "Retry-After": String(error.retryAfterSeconds) },
      }
    );
  }

  if (
    error instanceof EnquiryValidationError ||
    error instanceof StorageValidationError
  ) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const message =
    error instanceof Error ? error.message : "An unexpected error occurred.";

  // Avoid exposing raw database internals while returning clear operational info
  if (
    message.toLowerCase().includes("duplicate key") ||
    message.toLowerCase().includes("unique constraint")
  ) {
    return NextResponse.json(
      { error: "A record with this unique identifier or slug already exists." },
      { status: 409 }
    );
  }

  if (message.toLowerCase().includes("foreign key")) {
    return NextResponse.json(
      {
        error:
          "This item is referenced by existing records and cannot be deleted.",
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ error: message }, { status: 500 });
}
