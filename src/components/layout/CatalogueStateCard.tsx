"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CatalogueStateCardProps {
  mode: "unconfigured" | "error" | "empty";
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function CatalogueStateCard({
  mode,
  title,
  description,
  actionHref,
  actionLabel,
}: CatalogueStateCardProps) {
  const router = useRouter();

  const Icon =
    mode === "unconfigured"
      ? Database
      : mode === "error"
        ? AlertCircle
        : Database;

  return (
    <Card className="mx-auto max-w-2xl border-dashed border-[#cdd9c7] bg-white/90 p-8 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf3e8] text-[#173F2B]">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-bold text-[#173F2B]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5b675d]">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.refresh()}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
        {actionHref && actionLabel ? (
          <Button asChild>
            <a href={actionHref}>{actionLabel}</a>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
