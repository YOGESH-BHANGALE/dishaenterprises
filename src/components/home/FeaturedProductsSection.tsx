import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ProductEntity } from "@/models/product.model";
import { ProductGridWithModal } from "@/components/products/ProductGridWithModal";
import { CatalogueStateCard } from "@/components/layout/CatalogueStateCard";
import { Button } from "@/components/ui/button";

interface FeaturedProductsSectionProps {
  configured: boolean;
  products: ProductEntity[];
  error?: string;
}

export function FeaturedProductsSection({
  configured,
  products,
  error,
}: FeaturedProductsSectionProps) {
  return (
    <section className="border-y border-[#dce5d7] bg-white py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              Featured Irrigation Components
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
              Select Components Directly for Your Enquiry
            </h2>
            <p className="mt-3 text-base text-[#5b675d]">
              Add multiple fittings, tools, or Black Ghadi Pipe rolls into your
              requirement list and submit once for a consolidated quotation.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/products">
              Explore Full Catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10">
          {!configured ? (
            <CatalogueStateCard
              mode="unconfigured"
              title="Featured Products Will Load From Your Database"
              description="Once Supabase environment variables and seed data are configured, products marked as Featured in the Admin Dashboard will appear here automatically."
            />
          ) : error ? (
            <CatalogueStateCard
              mode="error"
              title="Could Not Load Featured Products"
              description={error}
            />
          ) : products.length === 0 ? (
            <CatalogueStateCard
              mode="empty"
              title="No Featured Products Selected Yet"
              description="Browse the full product catalogue or mark products as Featured from the Admin Dashboard."
              actionHref="/products"
              actionLabel="Browse Catalogue"
            />
          ) : (
            <ProductGridWithModal products={products} />
          )}
        </div>
      </div>
    </section>
  );
}
