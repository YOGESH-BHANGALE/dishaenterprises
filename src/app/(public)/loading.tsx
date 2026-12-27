import {
  CategoryGridSkeleton,
  HeroSkeleton,
  ProductGridSkeleton,
} from "@/components/skeletons/CatalogueSkeletons";

export default function HomeLoading() {
  return (
    <div>
      <HeroSkeleton />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
        <CategoryGridSkeleton count={7} />
        <ProductGridSkeleton count={6} />
      </div>
    </div>
  );
}
