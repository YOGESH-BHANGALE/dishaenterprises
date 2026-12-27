import type { Metadata } from "next";
import { adminController } from "@/controllers/admin.controller";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy policy governing customer contact and requirement enquiry data submitted on the DishaEnterprises platform.",
  alternates: { canonical: "/privacy-policy" },
};

export default async function PrivacyPolicyPage() {
  const settings = await adminController.getPublicSiteSettings();

  return (
    <div className="bg-[#F8FAF5] py-12 md:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#dce5d7] bg-white p-8 shadow-xs sm:p-12 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              Legal &amp; Data Protection
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-[#173F2B]">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-[#5b675d]">
              Template policy for {settings.companyName} customer enquiry
              handling.
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[#414d43]">
            <h2 className="text-lg font-bold text-[#173F2B]">
              1. Information We Collect
            </h2>
            <p>
              When you submit a product requirement enquiry on{" "}
              {settings.companyName}, we collect the information you voluntarily
              provide: full name, mobile number, optional WhatsApp number,
              optional email address, village/town, district, state, PIN code,
              optional delivery address, general message, and the selected
              irrigation products, sizes, units, and quantities.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#414d43]">
            <h2 className="text-lg font-bold text-[#173F2B]">
              2. How We Use Enquiry Information
            </h2>
            <p>
              Enquiry details are used strictly to prepare quotations, verify
              product availability, coordinate agricultural component dispatch,
              and communicate with you regarding your request via phone,
              WhatsApp, or email. This website does not collect online payment
              credentials or process automated financial checkouts.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#414d43]">
            <h2 className="text-lg font-bold text-[#173F2B]">
              3. Data Storage &amp; Access Control
            </h2>
            <p>
              Submitted enquiries are stored securely in a restricted PostgreSQL
              database protected by Row Level Security. Customer enquiry records
              are accessible only to authorized administrators of{" "}
              {settings.companyName} and are never publicly listed or sold to
              third parties.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#414d43]">
            <h2 className="text-lg font-bold text-[#173F2B]">
              4. Draft Browser Storage
            </h2>
            <p>
              While browsing products, your temporary &ldquo;My
              Requirements&rdquo; selection is stored locally in your browser so
              selected items persist across pages until you submit your enquiry
              or clear the list.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#414d43]">
            <h2 className="text-lg font-bold text-[#173F2B]">
              5. Contact for Data Requests
            </h2>
            <p>
              To request updates or deletion of a previously submitted enquiry,
              please contact {settings.companyName} at{" "}
              {settings.email || "the configured business email"} or{" "}
              {settings.contactNumber || "our listed phone number"}.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
