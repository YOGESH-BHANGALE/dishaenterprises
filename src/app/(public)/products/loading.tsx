import { ProductGridSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      <Skeleton className="h-16 w-full rounded-2xl" />
      <ProductGridSkeleton count={6} />
    </div>
  );
}
