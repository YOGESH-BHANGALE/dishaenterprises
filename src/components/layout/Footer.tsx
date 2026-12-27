import { cacheLife } from "next/cache";
import Link from "next/link";
import { Mail, MapPin, Phone, Clock, MessageSquare } from "lucide-react";
import type { SiteSettingsEntity } from "@/models/admin.model";
import type { CategoryEntity } from "@/models/category.model";
import { buildWhatsAppClickToChatUrl } from "@/lib/utils/format";
import { getPublicSocialLinks } from "@/components/layout/social-links";

interface FooterProps {
  settings: SiteSettingsEntity;
  categories: CategoryEntity[];
}

async function getCopyrightYear(): Promise<string> {
  "use cache";
  cacheLife("days");
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export async function Footer({ settings, categories }: FooterProps) {
  const year = await getCopyrightYear();
  const socialLinks = getPublicSocialLinks(settings.socialLinks);
  const waHref = settings.whatsappNumber
    ? buildWhatsAppClickToChatUrl(
        settings.whatsappNumber,
        `Hello ${settings.companyName}, I would like to enquire about drip irrigation components.`
      )
    : null;

  return (
    <footer className="mt-auto border-t border-[#173F2B]/10 bg-[#173F2B] text-[#dce8dc]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div>
              <div className="text-xl font-extrabold tracking-tight text-white">
                {settings.companyName}
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B7D96B]">
                Agricultural Irrigation Components
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#c6d6c8]">
              {settings.footerContent ||
                "Reliable drip irrigation fittings, accessories, and Black Ghadi Pipe engineered for dependable agricultural field networks."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D50] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#256741] transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  WhatsApp Enquiry
                </a>
              )}
            </div>
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#d3e2d4] hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#B7D96B]">
              Product Categories
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/products/${cat.slug}`}
                      className="text-[#d3e2d4] hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    href="/products"
                    className="text-[#d3e2d4] hover:text-white transition-colors"
                  >
                    Browse Full Catalogue
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#B7D96B]">
              Platform Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/products"
                  className="hover:text-white transition-colors"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/enquiry"
                  className="hover:text-white transition-colors"
                >
                  Submit Requirement Enquiry
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-white transition-colors"
                >
                  About {settings.companyName}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-white transition-colors"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#B7D96B]">
              Contact &amp; Supply Desk
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#d3e2d4]">
              {settings.contactNumber && (
                <li className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#B7D96B] mt-0.5" />
                  <a
                    href={`tel:${settings.contactNumber.replace(/\s+/g, "")}`}
                    className="hover:text-white transition-colors"
                  >
                    {settings.contactNumber}
                  </a>
                </li>
              )}
              {settings.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#B7D96B] mt-0.5" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="[overflow-wrap:anywhere] hover:text-white transition-colors"
                  >
                    {settings.email}
                  </a>
                </li>
              )}
              {settings.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#B7D96B] mt-0.5" />
                  <span>
                    {[settings.address, settings.city, settings.state, settings.pincode]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </li>
              )}
              {settings.businessHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[#B7D96B] mt-0.5" />
                  <span>{settings.businessHours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-xs text-[#adc2ae] sm:flex-row">
          <p>
            &copy; {year} {settings.companyName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/admin/login" className="hover:text-white">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
