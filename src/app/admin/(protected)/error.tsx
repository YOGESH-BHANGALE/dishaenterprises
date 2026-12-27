"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertCircle className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold text-[#173F2B]">
        This Page Could Not Be Loaded
      </h1>
      <p className="mt-2 text-sm text-[#5b675d]">
        The information could not be read from the database. Please try again in
        a moment.
      </p>
      <Button type="button" onClick={() => retry()} className="mt-6">
        <RefreshCw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
