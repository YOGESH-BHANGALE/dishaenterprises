import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { categoryController } from "@/controllers/category.controller";
import { productController } from "@/controllers/product.controller";
import type { ProductSortOption } from "@/repositories/product.repository";
import { CatalogueFilterBar } from "@/components/products/CatalogueFilterBar";
import { ProductGridWithModal } from "@/components/products/ProductGridWithModal";
import { CatalogueStateCard } from "@/components/layout/CatalogueStateCard";
import { ProductGridSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Products Catalogue | Irrigation Fittings & Black Ghadi Pipe",
  description:
    "Browse all active agricultural drip irrigation components from DishaEnterprises: Connectors & Fittings, Grommet, Take-off, End Cap, Punch, Stakes, and Black Ghadi Pipe.",
  alternates: {
    canonical: "/products",
  },
};

function parseSortOption(raw?: string): ProductSortOption {
  if (
    raw === "newest" ||
    raw === "name-asc" ||
    raw === "name-desc" ||
    raw === "featured"
  ) {
    return raw;
  }
  return "featured";
}

async function CatalogueContent({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const activeCategorySlug = params.category?.trim() || undefined;
  const search = params.search?.trim() || undefined;
  const sort = parseSortOption(params.sort);
  const page = Math.max(1, Number(params.page || "1") || 1);

  const [categoriesRes, productsRes] = await Promise.all([
    categoryController.getPublicCategories(),
    productController.getPublicProducts({
      categorySlug: activeCategorySlug,
      search,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const buildPageHref = (targetPage: number) => {
    const qs = new URLSearchParams();
    if (activeCategorySlug) qs.set("category", activeCategorySlug);
    if (search) qs.set("search", search);
    if (sort !== "featured") qs.set("sort", sort);
    if (targetPage > 1) qs.set("page", String(targetPage));
    const str = qs.toString();
    return str ? `/products?${str}` : "/products";
  };

  return (
    <div className="space-y-8">
      <CatalogueFilterBar
        categories={categoriesRes.categories}
        activeCategorySlug={activeCategorySlug}
        initialSearch={search ?? ""}
        initialSort={sort}
      />

      {!productsRes.configured ? (
        <CatalogueStateCard
          mode="unconfigured"
          title="Database Connection Not Configured Yet"
          description="Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and run the SQL migrations + seed script to populate your active irrigation catalogue."
        />
      ) : productsRes.error ? (
        <CatalogueStateCard
          mode="error"
          title="Unable to Load Product Catalogue"
          description={productsRes.error}
        />
      ) : productsRes.data.items.length === 0 ? (
        <CatalogueStateCard
          mode="empty"
          title="No Matching Products Found"
          description="Try clearing your search filter or choosing another category to browse all active irrigation accessories."
          actionHref="/products"
          actionLabel="Reset Filters"
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs font-medium text-[#5b675d]">
            <span>
              Showing {productsRes.data.items.length} of{" "}
              {productsRes.data.total} active component
              {productsRes.data.total === 1 ? "" : "s"}
            </span>
            <span>
              Page {productsRes.data.page} of{" "}
              {Math.max(1, productsRes.data.totalPages)}
            </span>
          </div>

          <ProductGridWithModal products={productsRes.data.items} />

          {productsRes.data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {page > 1 && (
                <Button variant="outline" asChild>
                  <Link href={buildPageHref(page - 1)}>Previous</Link>
                </Button>
              )}
              {Array.from({ length: productsRes.data.totalPages }).map(
                (_, idx) => {
                  const num = idx + 1;
                  return (
                    <Button
                      key={num}
                      variant={num === page ? "default" : "outline"}
                      size="sm"
                      asChild
                    >
                      <Link href={buildPageHref(num)}>{num}</Link>
                    </Button>
                  );
                }
              )}
              {page < productsRes.data.totalPages && (
                <Button variant="outline" asChild>
                  <Link href={buildPageHref(page + 1)}>Next</Link>
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  return (
    <div className="bg-[#F8FAF5] py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
            Irrigation Component Catalogue
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
            Browse Products &amp; Select for Enquiry
          </h1>
          <p className="mt-3 text-base text-[#5b675d]">
            Filter by category, search specific component sizes, and add multiple
            items into your requirement list to request one consolidated quote.
          </p>
        </div>

        <Suspense fallback={<ProductGridSkeleton count={6} />}>
          <CatalogueContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
