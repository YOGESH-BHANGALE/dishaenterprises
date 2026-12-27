import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { adminController } from "@/controllers/admin.controller";
import { categoryController } from "@/controllers/category.controller";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about DishaEnterprises, our agricultural drip irrigation fittings focus, and our structured multi-product requirement workflow.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const [settings, categoriesRes] = await Promise.all([
    adminController.getPublicSiteSettings(),
    categoryController.getPublicCategories(),
  ]);

  return (
    <div className="bg-[#F8FAF5] py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              About {settings.companyName}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
              Dependable Drip Irrigation Components &amp; Black Ghadi Pipe
            </h1>
            <p className="text-base leading-relaxed text-[#414d43]">
              {settings.aboutIntro}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/products">
                  Explore Product Catalogue
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/enquiry">Send Your Requirement</Link>
              </Button>
            </div>
          </div>

          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-[#dce5d7] bg-white shadow-md lg:col-span-6">
            <Image
              src="/images/hero-irrigation.jpg"
              alt="Agricultural drip irrigation components in the field"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#173F2B]">
            Business Values &amp; Procurement Focus
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {settings.aboutValues.map((value) => (
              <div
                key={value.title}
                className="rounded-2xl border border-[#dce5d7] bg-white p-6 shadow-xs"
              >
                <CheckCircle2 className="h-6 w-6 text-[#2E7D50]" />
                <h3 className="mt-4 text-lg font-bold text-[#173F2B]">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5b675d]">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {categoriesRes.categories.length > 0 && (
          <section className="rounded-3xl border border-[#dce5d7] bg-white p-6 sm:p-8 space-y-5">
            <h2 className="text-2xl font-extrabold text-[#173F2B]">
              Core Irrigation Product Families
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoriesRes.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products/${cat.slug}`}
                  className="flex items-center justify-between rounded-xl border border-[#edf3e8] bg-[#F8FAF5] p-4 hover:border-[#2E7D50]/50 transition-colors"
                >
                  <div>
                    <div className="font-bold text-[#173F2B]">{cat.name}</div>
                    {cat.description && (
                      <div className="mt-1 text-xs text-[#5b675d] line-clamp-1">
                        {cat.description}
                      </div>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#2E7D50]" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
