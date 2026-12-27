import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { AuthError } from "@/services/auth.service";
import { EnquiryValidationError } from "@/services/enquiry.service";
import { RateLimitError } from "@/controllers/enquiry.controller";
import { StorageValidationError } from "@/services/storage.service";
import { NotFoundError, RequestValidationError } from "@/lib/utils/errors";

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new RequestValidationError("Invalid JSON request body.");
  }
}

export function handleApiError(error: unknown) {
  // Next.js signals such as "this route is dynamic" are thrown too, and are not faults.
  unstable_rethrow(error);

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
    error instanceof StorageValidationError ||
    error instanceof RequestValidationError
  ) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  const message = error instanceof Error ? error.message : String(error);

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

  // Anything left is a fault on our side. Its message can name tables, columns or
  // environment variables, so it goes to the server log and not to the caller.
  console.error("[api] unhandled error:", error);
  return NextResponse.json(
    { error: "Something went wrong on our side. Please try again in a moment." },
    { status: 500 }
  );
}
