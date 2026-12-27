import Link from "next/link";
import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageSquare, Phone, ArrowRight } from "lucide-react";
import { adminController } from "@/controllers/admin.controller";
import { buildWhatsAppClickToChatUrl } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact DishaEnterprises for drip irrigation component enquiries, bulk supply quotes, and Black Ghadi Pipe specifications.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await adminController.getPublicSiteSettings();
  const mapUrl =
    settings.googleMapsEmbedUrl ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ||
    null;

  const waHref = settings.whatsappNumber
    ? buildWhatsAppClickToChatUrl(
        settings.whatsappNumber,
        `Hello ${settings.companyName}, I have an enquiry regarding irrigation components.`
      )
    : null;

  return (
    <div className="bg-[#F8FAF5] py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2E7D50]">
            Contact {settings.companyName}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#173F2B] sm:text-4xl">
            Get in Touch With Our Supply Team
          </h1>
          <p className="mt-3 text-base text-[#5b675d]">
            For multi-product quotations, use our online requirement form. For
            direct calls, WhatsApp, or visits, reach us using the details below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e8] text-[#173F2B]">
                  <Phone className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#173F2B]">
                  Phone Number
                </h2>
                <p className="text-sm font-semibold text-[#202820]">
                  {settings.contactNumber || "Configure in Admin Settings"}
                </p>
                {settings.contactNumber && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`tel:${settings.contactNumber.replace(/\s+/g, "")}`}>
                      Call Now
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e8] text-[#2E7D50]">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#173F2B]">
                  WhatsApp Desk
                </h2>
                <p className="text-sm font-semibold text-[#202820]">
                  {settings.whatsappNumber || "Configure in Admin Settings"}
                </p>
                {waHref && (
                  <div className="space-y-1.5">
                    <Button variant="secondary" size="sm" asChild>
                      <a href={waHref} target="_blank" rel="noopener noreferrer">
                        Open WhatsApp Chat
                      </a>
                    </Button>
                    <p className="text-[11px] text-[#5b675d]">
                      Opens WhatsApp with a prefilled message (press Send to deliver).
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e8] text-[#173F2B]">
                  <Mail className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#173F2B]">
                  Email Address
                </h2>
                <p className="text-sm font-semibold text-[#202820] [overflow-wrap:anywhere]">
                  {settings.email || "Configure in Admin Settings"}
                </p>
                {settings.email && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${settings.email}`}>Send Email</a>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e8] text-[#173F2B]">
                  <Clock className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#173F2B]">
                  Business Hours
                </h2>
                <p className="text-sm text-[#5b675d]">
                  {settings.businessHours ||
                    "Monday – Saturday: 9:00 AM – 6:30 PM"}
                </p>
                <Button asChild size="sm">
                  <Link href="/enquiry">
                    Go to Requirement Form
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-6 overflow-hidden">
            <CardContent className="flex h-full flex-col p-6 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-[#2E7D50] mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-[#173F2B]">
                    Business Address
                  </h2>
                  <p className="mt-1 text-sm text-[#5b675d]">
                    {[settings.address, settings.city, settings.state, settings.pincode]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>

              {mapUrl ? (
                <div className="relative min-h-[280px] flex-1 overflow-hidden rounded-2xl border border-[#dce5d7]">
                  <iframe
                    src={mapUrl}
                    title={`${settings.companyName} Location Map`}
                    className="h-full w-full min-h-[280px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="flex min-h-[260px] flex-1 items-center justify-center rounded-2xl border border-dashed border-[#cdd9c7] bg-[#F8FAF5] p-6 text-center">
                  <div className="max-w-sm space-y-2">
                    <MapPin className="mx-auto h-8 w-8 text-[#2E7D50]" />
                    <div className="text-sm font-bold text-[#173F2B]">
                      Google Maps Location Not Configured Yet
                    </div>
                    <p className="text-xs text-[#5b675d]">
                      Once a verified Google Maps embed URL is saved in Admin
                      &rarr; Website Settings, an interactive map will appear
                      here.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
