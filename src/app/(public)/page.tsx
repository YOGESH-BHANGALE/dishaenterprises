import { Suspense } from "react";
import type { Metadata } from "next";
import { adminController } from "@/controllers/admin.controller";
import { categoryController } from "@/controllers/category.controller";
import { productController } from "@/controllers/product.controller";
import { HeroSection } from "@/components/home/HeroSection";
import { BusinessHighlightsSection } from "@/components/home/BusinessHighlightsSection";
import { CategoryShowcaseSection } from "@/components/home/CategoryShowcaseSection";
import { FeaturedProductsSection } from "@/components/home/FeaturedProductsSection";
import {
  BulkRequirementCtaSection,
  EnquiryProcessSection,
  HomeContactSection,
  WhyChooseSection,
} from "@/components/home/LandingSections";
import {
  CategoryGridSkeleton,
  ProductGridSkeleton,
} from "@/components/skeletons/CatalogueSkeletons";

export const metadata: Metadata = {
  title: "Reliable Irrigation Components. Better Farming.",
  description:
    "Explore DishaEnterprises drip irrigation fittings, grommets, take-offs, end caps, punches, emitter stakes, and black agricultural lay-flat Ghadi pipe.",
  alternates: {
    canonical: "/",
  },
};

async function AsyncCategoriesBlock() {
  const result = await categoryController.getPublicCategories();
  return (
    <CategoryShowcaseSection
      configured={result.configured}
      categories={result.categories}
      error={result.error}
    />
  );
}

async function AsyncFeaturedProductsBlock() {
  const result = await productController.getPublicProducts({
    featuredOnly: true,
    sort: "featured",
    pageSize: 6,
  });

  return (
    <FeaturedProductsSection
      configured={result.configured}
      products={result.data.items}
      error={result.error}
    />
  );
}

async function AsyncContactBlock() {
  const settings = await adminController.getPublicSiteSettings();
  return <HomeContactSection settings={settings} />;
}

export default async function HomePage() {
  const settings = await adminController.getPublicSiteSettings();

  return (
    <>
      <HeroSection companyName={settings.companyName} />

      <BusinessHighlightsSection />

      <Suspense
        fallback={
          <section className="py-16 bg-[#F8FAF5]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <CategoryGridSkeleton count={7} />
            </div>
          </section>
        }
      >
        <AsyncCategoriesBlock />
      </Suspense>

      <Suspense
        fallback={
          <section className="border-y border-[#dce5d7] bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ProductGridSkeleton count={6} />
            </div>
          </section>
        }
      >
        <AsyncFeaturedProductsBlock />
      </Suspense>

      <WhyChooseSection companyName={settings.companyName} />

      <EnquiryProcessSection />

      <BulkRequirementCtaSection />

      <Suspense fallback={null}>
        <AsyncContactBlock />
      </Suspense>
    </>
  );
}
