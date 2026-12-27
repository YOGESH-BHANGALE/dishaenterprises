import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import type { CategoryEntity } from "@/models/category.model";
import { CatalogueStateCard } from "@/components/layout/CatalogueStateCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FadeIn, SubtleHoverCard } from "@/components/ui/motion";

interface CategoryShowcaseSectionProps {
  configured: boolean;
  categories: CategoryEntity[];
  error?: string;
}

export function CategoryShowcaseSection({
  configured,
  categories,
  error,
}: CategoryShowcaseSectionProps) {
  return (
    <section className="py-16 md:py-20 bg-[#F8FAF5]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              Product Categories
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
              Irrigation Components Built for Field Reliability
            </h2>
            <p className="mt-3 text-base text-[#5b675d]">
              Explore dynamically managed product families — from lateral drip
              fittings and installation tools to pure Black Ghadi lay-flat pipes.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/products">
              View All Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10">
          {!configured ? (
            <CatalogueStateCard
              mode="unconfigured"
              title="Connect Supabase to Load Live Categories"
              description="Configure your Supabase URL and publishable key in .env.local and run the provided migrations & seed SQL to display your live irrigation categories."
              actionHref="/products"
              actionLabel="Check Catalogue Status"
            />
          ) : error ? (
            <CatalogueStateCard
              mode="error"
              title="Unable to Load Categories"
              description={error}
            />
          ) : categories.length === 0 ? (
            <CatalogueStateCard
              mode="empty"
              title="No Active Categories Found"
              description="Create or activate product categories from the Admin Dashboard to populate this section."
              actionHref="/admin/categories"
              actionLabel="Manage Categories"
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category, idx) => (
                <FadeIn key={category.id} delay={Math.min(idx * 0.04, 0.25)}>
                  <SubtleHoverCard className="h-full">
                    <Link
                      href={`/products/${category.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#dce5d7] bg-white shadow-xs transition-all hover:border-[#2E7D50]/50 hover:shadow-md"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F7F0]">
                        {category.imageUrl ? (
                          <Image
                            src={category.imageUrl}
                            alt={category.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                            <FolderOpen className="h-9 w-9" />
                          </div>
                        )}
                        {category.slug === "black-ghadi-pipe" && (
                          <Badge className="absolute left-3 top-3 bg-[#173F2B] text-[#B7D96B]">
                            Black Only
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-[#173F2B] group-hover:text-[#2E7D50] transition-colors">
                            {category.name}
                          </h3>
                          {typeof category.productCount === "number" && (
                            <Badge variant="secondary" className="text-[11px]">
                              {category.productCount} item
                              {category.productCount === 1 ? "" : "s"}
                            </Badge>
                          )}
                        </div>
                        {category.description && (
                          <p className="mt-2 text-xs leading-relaxed text-[#5b675d] line-clamp-2">
                            {category.description}
                          </p>
                        )}
                        <div className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-[#2E7D50]">
                          Browse Category
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </Link>
                  </SubtleHoverCard>
                </FadeIn>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
