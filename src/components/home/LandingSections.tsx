import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
} from "lucide-react";
import {
  ENQUIRY_PROCESS_STEPS,
  WHY_CHOOSE_HIGHLIGHTS,
} from "@/lib/constants/irrigation";
import type { SiteSettingsEntity } from "@/models/admin.model";
import { buildWhatsAppClickToChatUrl } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/ui/motion";

export function WhyChooseSection({ companyName }: { companyName: string }) {
  return (
    <section className="py-16 md:py-20 bg-[#F8FAF5] bg-agri-grid">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <FadeIn className="space-y-5 lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              Why Choose {companyName}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
              Built Around Real Farm &amp; Dealer Procurement Needs
            </h2>
            <p className="text-base leading-relaxed text-[#5b675d]">
              Irrigation installations rarely need just a single fitting. We
              structured our platform around multi-component selection so dealers,
              contractors, and farmers can specify exact sizes and units without
              confusion.
            </p>
            <div className="rounded-2xl border border-[#dce5d7] bg-white p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-6 w-6 shrink-0 text-[#2E7D50]" />
                <div>
                  <div className="text-sm font-bold text-[#173F2B]">
                    Black Ghadi Pipe Specialist Configuration
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5b675d]">
                    Our Black Ghadi Pipe catalogue focuses strictly on Black
                    agricultural lay-flat pipes with configurable diameters, roll
                    lengths, wall thicknesses, and pressure ratings.
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
            {WHY_CHOOSE_HIGHLIGHTS.map((item, idx) => (
              <FadeIn key={item.title} delay={idx * 0.06}>
                <div className="h-full rounded-2xl border border-[#dce5d7] bg-white p-6 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#2E7D50]">
                    0{idx + 1}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[#173F2B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5b675d]">
                    {item.description}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EnquiryProcessSection() {
  return (
    <section className="border-y border-[#dce5d7] bg-white py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
            How It Works
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
            From Component Selection to Quote Enquiry in 4 Steps
          </h2>
          <p className="mt-3 text-base text-[#5b675d]">
            No complicated checkout or payment gateways — simply select your
            required components and send one complete requirement to our desk.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {ENQUIRY_PROCESS_STEPS.map((step, idx) => (
            <FadeIn key={step.step} delay={idx * 0.06}>
              <div className="relative flex h-full flex-col rounded-2xl border border-[#dce5d7] bg-[#F8FAF5] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#173F2B] font-mono text-sm font-bold text-[#B7D96B]">
                  {step.step}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#173F2B]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5b675d]">
                  {step.description}
                </p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BulkRequirementCtaSection() {
  return (
    <section className="py-16 bg-[#F8FAF5]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#173F2B] via-[#1D4E35] to-[#2E7D50] px-6 py-12 text-white shadow-xl sm:px-12 md:py-16">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <span className="inline-block rounded-full bg-[#B7D96B]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#B7D96B]">
                Bulk &amp; Project Requirements
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Planning an Agricultural Project or Dealer Stock Order?
              </h2>
              <p className="text-base text-[#dceadd]">
                Combine lateral connectors, grommets, take-offs, end caps,
                stakes, punches, and Black Ghadi Pipe rolls into one structured
                enquiry for faster quotation turnaround.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" variant="accent" asChild>
                <Link href="/enquiry">
                  <ClipboardList className="h-4 w-4" />
                  Request a Quote
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link href="/products">
                  Browse Catalogue
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeContactSection({
  settings,
}: {
  settings: SiteSettingsEntity;
}) {
  const waHref = settings.whatsappNumber
    ? buildWhatsAppClickToChatUrl(
        settings.whatsappNumber,
        `Hello ${settings.companyName}, I want to enquire about irrigation components.`
      )
    : null;

  return (
    <section className="border-t border-[#dce5d7] bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
              Direct Contact
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#173F2B]">
              Speak With Our Irrigation Supply Desk
            </h2>
            <p className="text-sm leading-relaxed text-[#5b675d]">
              Reach out directly by phone, WhatsApp, or email for component
              specifications, bulk packaging options, or regional dispatch
              coordination.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/contact">
                  Open Contact Page
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              {waHref && (
                <Button variant="outline" asChild>
                  <a href={waHref} target="_blank" rel="noopener noreferrer">
                    <MessageSquare className="h-4 w-4 text-[#2E7D50]" />
                    Message on WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-2xl border border-[#dce5d7] bg-[#F8FAF5] p-5">
              <Phone className="h-5 w-5 text-[#2E7D50]" />
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-[#5b675d]">
                Phone &amp; WhatsApp
              </div>
              <div className="mt-1 text-sm font-bold text-[#173F2B]">
                {settings.contactNumber || "Configure in Admin Settings"}
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce5d7] bg-[#F8FAF5] p-5">
              <Mail className="h-5 w-5 text-[#2E7D50]" />
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-[#5b675d]">
                Email Address
              </div>
              <div className="mt-1 text-sm font-bold text-[#173F2B] [overflow-wrap:anywhere]">
                {settings.email || "Configure in Admin Settings"}
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce5d7] bg-[#F8FAF5] p-5">
              <MapPin className="h-5 w-5 text-[#2E7D50]" />
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-[#5b675d]">
                Supply Location
              </div>
              <div className="mt-1 text-sm font-bold text-[#173F2B]">
                {[settings.city, settings.state]
                  .filter(Boolean)
                  .join(", ") || "Configure in Admin Settings"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
