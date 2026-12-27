"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  // Server errors carry a digest and, in production, only a generic framework
  // message that means nothing to a customer.
  const message = error.digest ? null : error.message;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertCircle className="h-7 w-7" />
      </div>
      <h2 className="text-2xl font-extrabold text-[#173F2B]">
        Something Went Wrong
      </h2>
      <p className="mt-2 text-sm text-[#5b675d]">
        {message || "We encountered an error loading this catalogue view."}
      </p>
      <Button type="button" onClick={() => retry()} className="mt-6">
        <RefreshCw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
