import { Suspense } from "react";
import { adminController } from "@/controllers/admin.controller";
import { categoryController } from "@/controllers/category.controller";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RequirementsDrawer } from "@/components/enquiry/RequirementsDrawer";
import { MobileStickyRequirementBar } from "@/components/layout/MobileStickyRequirementBar";
import { getSiteUrl } from "@/config/env";

async function PublicShell({ children }: { children: React.ReactNode }) {
  const [settings, categoriesResult] = await Promise.all([
    adminController.getPublicSiteSettings(),
    categoryController.getPublicCategories(),
  ]);

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.companyName,
    url: getSiteUrl(),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.contactNumber ? { telephone: settings.contactNumber } : {}),
    ...(settings.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: settings.address,
            addressLocality: settings.city || undefined,
            addressRegion: settings.state || undefined,
            postalCode: settings.pincode || undefined,
            addressCountry: "IN",
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <AnnouncementBar text={settings.announcementText} />
      <Navbar companyName={settings.companyName} logoUrl={settings.logoUrl} />
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      <Footer settings={settings} categories={categoriesResult.categories} />
      <RequirementsDrawer />
      <MobileStickyRequirementBar />
    </>
  );
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF5]">
      <Suspense
        fallback={
          <div className="min-h-screen flex flex-col bg-[#F8FAF5]">
            <div className="h-[72px] border-b border-[#dce5d7] bg-white/90" />
            <main className="flex-1">{children}</main>
          </div>
        }
      >
        <PublicShell>{children}</PublicShell>
      </Suspense>
    </div>
  );
}
