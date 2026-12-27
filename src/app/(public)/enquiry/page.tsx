import { Suspense } from "react";
import type { Metadata } from "next";
import { productController } from "@/controllers/product.controller";
import { EnquiryFormClient } from "@/components/enquiry/EnquiryFormClient";
import { EnquiryListSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Submit Product Requirement Enquiry",
  description:
    "Review your selected agricultural irrigation components, set quantities and units, and submit a unified requirement enquiry to DishaEnterprises.",
  alternates: {
    canonical: "/enquiry",
  },
};

async function EnquiryContainer() {
  const productsRes = await productController.getPublicProducts({
    page: 1,
    pageSize: 48,
    sort: "featured",
  });

  return (
    <EnquiryFormClient
      catalogProducts={productsRes.data.items}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
    />
  );
}

export default function EnquiryPage() {
  return (
    <div className="bg-[#F8FAF5] py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
            Multi-Product Requirement Submission
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
            Request a Quote for Selected Components
          </h1>
          <p className="mt-3 text-base text-[#5b675d]">
            Verify your component quantities and units below, enter your contact
            details, and submit one enquiry to receive a reference number.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <EnquiryListSkeleton />
              </div>
              <div className="lg:col-span-7">
                <Skeleton className="h-[520px] w-full rounded-2xl" />
              </div>
            </div>
          }
        >
          <EnquiryContainer />
        </Suspense>
      </div>
    </div>
  );
}
