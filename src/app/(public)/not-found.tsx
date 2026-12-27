import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicNotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#edf3e8] text-[#173F2B]">
        <SearchX className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-extrabold text-[#173F2B]">
        Component or Page Not Found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#5b675d]">
        The requested product, category, or page could not be found or is no
        longer active in the catalogue.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/products">Browse All Products</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
