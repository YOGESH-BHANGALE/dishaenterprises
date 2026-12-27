import { EnquiryListSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function EnquiryLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <Skeleton className="h-10 w-80" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <EnquiryListSkeleton />
        </div>
        <div className="lg:col-span-7">
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
