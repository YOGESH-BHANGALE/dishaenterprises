import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, Layers, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/ui/motion";

export function HeroSection({ companyName }: { companyName: string }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#173F2B] via-[#1B4A33] to-[#235D3E] text-white">
      <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#B7D96B_1px,transparent_1px)] [background-size:28px_28px]" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
        <FadeIn className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B7D96B]/40 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#B7D96B] backdrop-blur-xs">
            <Layers className="h-3.5 w-3.5" />
            <span>Precision Drip Components &amp; Black Ghadi Pipe</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
            Reliable Irrigation Components.{" "}
            <span className="text-[#B7D96B]">Better Farming.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#dceadd] sm:text-lg">
            {companyName} supplies essential drip irrigation fittings, EPDM
            grommets, take-offs, end caps, hole punches, emitter stakes, and
            black agricultural lay-flat Ghadi pipe. Browse sizes, build a
            multi-product requirement list, and submit one unified quote enquiry.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Button size="lg" variant="accent" asChild>
              <Link href="/products">
                Explore Products
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/enquiry">
                <ClipboardCheck className="h-4 w-4" />
                Send Your Requirement
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
            {[
              {
                title: "Drip Lateral Fittings",
                sub: "Tees, elbows, joiners, reducers & couplers",
              },
              {
                title: "Black Ghadi Pipe",
                sub: "Configurable diameters, rolls & thickness",
              },
              {
                title: "Single Quote Flow",
                sub: "Multi-product enquiry with reference ID",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/15 bg-white/8 p-3 backdrop-blur-xs"
              >
                <div className="text-xs font-bold text-[#B7D96B]">
                  {item.title}
                </div>
                <div className="mt-1 text-xs text-[#d6e6d8]">{item.sub}</div>
              </div>
            ))}
          </div>
        </FadeIn>

        <FadeIn delay={0.1} className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#123222] shadow-2xl">
            <div className="relative aspect-[16/10] w-full">
              <Image
                src="/images/hero-irrigation.jpg"
                alt="Precision agricultural drip irrigation lateral network across crop rows"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#173F2B]/80 via-transparent to-transparent" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#123222]/95 px-5 py-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#dceadd]">
                <ShieldCheck className="h-4 w-4 text-[#B7D96B]" />
                <span>
                  Built for agricultural distributors, installers &amp; growers
                </span>
              </div>
              <Link
                href="/products/black-ghadi-pipe"
                className="text-xs font-bold text-[#B7D96B] hover:underline"
              >
                View Black Ghadi Pipe &rarr;
              </Link>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
