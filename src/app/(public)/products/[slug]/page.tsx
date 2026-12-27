import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2, FolderOpen } from "lucide-react";
import { categoryController } from "@/controllers/category.controller";
import { productController } from "@/controllers/product.controller";
import type { ProductSortOption } from "@/repositories/product.repository";
import { getSiteUrl } from "@/config/env";
import { CatalogueFilterBar } from "@/components/products/CatalogueFilterBar";
import { CataloguePagination } from "@/components/products/CataloguePagination";
import { ProductGridWithModal } from "@/components/products/ProductGridWithModal";
import { ProductImageGallery } from "@/components/products/ProductImageGallery";
import { ProductDetailRequirementBox } from "@/components/products/ProductDetailRequirementBox";
import { CatalogueStateCard } from "@/components/layout/CatalogueStateCard";
import { ProductDetailSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Badge } from "@/components/ui/badge";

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const catRes = await categoryController.getPublicCategoryBySlug(slug);
  if (catRes.category) {
    return {
      title: `${catRes.category.name} | Agricultural Irrigation Components`,
      description:
        catRes.category.description ||
        `Browse ${catRes.category.name} irrigation components from DishaEnterprises.`,
      alternates: { canonical: `/products/${slug}` },
      openGraph: {
        title: catRes.category.name,
        description: catRes.category.description ?? undefined,
        images: catRes.category.imageUrl ? [catRes.category.imageUrl] : undefined,
      },
    };
  }

  const prodRes = await productController.getPublicProductDetail(slug);
  if (prodRes.product) {
    const rawTitle = prodRes.product.seoTitle || prodRes.product.name;
    const cleanTitle = rawTitle.replace(/\s*\|\s*DishaEnterprises$/i, "");
    return {
      title: cleanTitle,
      description:
        prodRes.product.seoDescription ||
        prodRes.product.shortDescription ||
        `Select ${prodRes.product.name} for your irrigation requirement enquiry.`,
      alternates: { canonical: `/products/${slug}` },
      openGraph: {
        title: rawTitle,
        description:
          prodRes.product.seoDescription ||
          prodRes.product.shortDescription ||
          undefined,
        images: prodRes.product.images[0]?.url
          ? [prodRes.product.images[0].url]
          : undefined,
      },
    };
  }

  return {
    title: "Component Not Found",
  };
}

async function CategoryOrProductContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ search?: string; sort?: string; page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  // 1. Check if slug corresponds to an active Category (/products/[category])
  const catRes = await categoryController.getPublicCategoryBySlug(slug);

  if (!catRes.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <CatalogueStateCard
          mode="unconfigured"
          title="Connect Supabase to View Category & Product Details"
          description="Configure your Supabase credentials in .env.local and run the migrations + seed script to inspect live categories and product specifications."
          actionHref="/products"
          actionLabel="Back to Catalogue"
        />
      </div>
    );
  }

  if (catRes.category) {
    const category = catRes.category;
    const search = query.search?.trim() || undefined;
    const sort = parseSortOption(query.sort);
    const page = Math.max(1, Number(query.page || "1") || 1);

    const productsRes = await productController.getPublicProducts({
      categorySlug: category.slug,
      search,
      sort,
      page,
      pageSize: 12,
    });

    const buildPageHref = (targetPage: number) => {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (sort !== "featured") qs.set("sort", sort);
      if (targetPage > 1) qs.set("page", String(targetPage));
      const str = qs.toString();
      return str
        ? `/products/${category.slug}?${str}`
        : `/products/${category.slug}`;
    };

    const isGhadi = category.slug === "black-ghadi-pipe";

    return (
      <div className="bg-[#F8FAF5] py-10 md:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E7D50] hover:text-[#173F2B]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Products
          </Link>

          <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#dce5d7] bg-white p-6 shadow-xs md:grid-cols-12 md:p-8">
            <div className="space-y-3 md:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">Product Category</Badge>
                {isGhadi && (
                  <Badge className="bg-[#173F2B] text-[#B7D96B]">
                    Black Colour Only
                  </Badge>
                )}
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
                {category.name}
              </h1>
              {category.description && (
                <p className="max-w-2xl text-base leading-relaxed text-[#5b675d]">
                  {category.description}
                </p>
              )}
              {isGhadi && (
                <p className="text-xs font-semibold text-[#2E7D50]">
                  Supplied strictly in Black lay-flat configuration with
                  admin-configurable diameters, roll lengths, thickness, and
                  pressure ratings.
                </p>
              )}
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#dce5d7] bg-[#F3F7F0] md:col-span-4">
              {category.imageUrl ? (
                <Image
                  src={category.imageUrl}
                  alt={category.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                  <FolderOpen className="h-10 w-10" />
                </div>
              )}
            </div>
          </div>

          <CatalogueFilterBar
            hideCategoryPills
            initialSearch={search ?? ""}
            initialSort={sort}
          />

          {productsRes.error ? (
            <CatalogueStateCard
              mode="error"
              title={`Unable to Load ${category.name}`}
              description={productsRes.error}
              actionHref={`/products/${category.slug}`}
              actionLabel="Reset Filters"
            />
          ) : productsRes.data.items.length === 0 ? (
            <CatalogueStateCard
              mode="empty"
              title={`No Active Products in ${category.name}`}
              description={
                search
                  ? "No items matched your search query inside this category."
                  : "Products added under this category from the Admin Dashboard will appear here."
              }
              actionHref={search ? `/products/${category.slug}` : "/products"}
              actionLabel={search ? "Clear Search" : "Browse Other Categories"}
            />
          ) : (
            <>
              <ProductGridWithModal products={productsRes.data.items} />
              <CataloguePagination
                page={page}
                totalPages={productsRes.data.totalPages}
                buildHref={buildPageHref}
              />
            </>
          )}
        </div>
      </div>
    );
  }

  // 2. Otherwise check if slug matches an active Product (/products/[slug])
  const prodRes = await productController.getPublicProductDetail(slug);
  if (!prodRes.product) {
    notFound();
  }

  const product = prodRes.product;
  const activeVariants = product.variants.filter((v) => v.is_active !== false);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description || undefined,
    sku: product.sku || undefined,
    brand: {
      "@type": "Brand",
      name: product.brand || "DishaEnterprises",
    },
    category: product.category?.name || undefined,
    image: product.images.map((i) =>
      i.url.startsWith("http") ? i.url : `${getSiteUrl()}${i.url}`
    ),
  };

  return (
    <div className="bg-[#F8FAF5] py-10 md:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5b675d]"
        >
          <Link href="/" className="hover:text-[#173F2B]">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-[#173F2B]">
            Products
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/products/${product.category.slug}`}
                className="text-[#2E7D50] hover:underline"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#173F2B]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ProductImageGallery
              images={product.images}
              productName={product.name}
            />
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {product.category && (
                  <Link href={`/products/${product.category.slug}`}>
                    <Badge variant="secondary">{product.category.name}</Badge>
                  </Link>
                )}
                {product.isFeatured && (
                  <Badge variant="accent">Featured Component</Badge>
                )}
                {product.colour && (
                  <Badge className="bg-[#173F2B] text-white">
                    Colour: {product.colour}
                  </Badge>
                )}
                {product.sku && (
                  <span className="font-mono text-xs text-[#5b675d]">
                    SKU: {product.sku}
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
                {product.name}
              </h1>

              {product.shortDescription && (
                <p className="text-base leading-relaxed text-[#414d43]">
                  {product.shortDescription}
                </p>
              )}
            </div>

            <ProductDetailRequirementBox product={product} />

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#dce5d7] bg-white px-4 py-3 text-xs text-[#5b675d]">
              <CheckCircle2 className="h-4 w-4 text-[#2E7D50]" />
              <span>
                Available Units:{" "}
                <strong className="text-[#173F2B]">
                  {product.availableUnits.join(", ")}
                </strong>
              </span>
              {product.minimumOrderQuantity ? (
                <span>
                  &bull; Minimum Order Quantity:{" "}
                  <strong className="text-[#173F2B]">
                    {product.minimumOrderQuantity}
                  </strong>
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-xl font-bold text-[#173F2B]">
              Product Overview
            </h2>
            <div className="rounded-2xl border border-[#dce5d7] bg-white p-6 text-sm leading-relaxed text-[#414d43]">
              {product.description ||
                product.shortDescription ||
                "Component specifications and detailed overview can be configured from the Admin Dashboard."}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-xl font-bold text-[#173F2B]">
              Technical Specifications
            </h2>
            {product.specifications.length > 0 ? (
              <div className="overflow-hidden rounded-2xl border border-[#dce5d7] bg-white">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-[#edf3e8]">
                    {product.specifications.map((spec, idx) => (
                      <tr key={`${spec.label}-${idx}`}>
                        <th className="w-2/5 bg-[#F8FAF5] px-5 py-3.5 font-semibold text-[#173F2B]">
                          {spec.label}
                        </th>
                        <td className="px-5 py-3.5 text-[#202820]">
                          {spec.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#cdd9c7] bg-white p-6 text-sm text-[#5b675d]">
                No technical specification rows have been entered for this
                component yet.
              </div>
            )}
          </div>
        </div>

        {activeVariants.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#173F2B]">
              Available Sizes &amp; Variants
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#dce5d7] bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#173F2B]">
                  <tr>
                    <th className="px-5 py-3.5">Variant / Size</th>
                    <th className="px-5 py-3.5">SKU</th>
                    <th className="px-5 py-3.5">Diameter</th>
                    <th className="px-5 py-3.5">Roll Length</th>
                    <th className="px-5 py-3.5">Thickness</th>
                    <th className="px-5 py-3.5">Pressure Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf3e8]">
                  {activeVariants.map((variant) => (
                    <tr key={variant.id}>
                      <td className="px-5 py-3.5 font-semibold text-[#173F2B]">
                        {variant.label}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#5b675d]">
                        {variant.sku || product.sku || "—"}
                      </td>
                      <td className="px-5 py-3.5">{variant.diameter || "—"}</td>
                      <td className="px-5 py-3.5">
                        {variant.roll_length || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        {variant.thickness || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        {variant.pressure_rating || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {prodRes.related.length > 0 && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold text-[#173F2B]">
                Related Irrigation Components
              </h2>
              {product.category && (
                <Link
                  href={`/products/${product.category.slug}`}
                  className="text-sm font-semibold text-[#2E7D50] hover:underline"
                >
                  View all in {product.category.name} &rarr;
                </Link>
              )}
            </div>
            <ProductGridWithModal products={prodRes.related} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductSlugOrCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ search?: string; sort?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <CategoryOrProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
