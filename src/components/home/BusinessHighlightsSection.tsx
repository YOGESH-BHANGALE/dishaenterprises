import { CheckCircle2, Layers, PackageCheck, SlidersHorizontal } from "lucide-react";
import { FadeIn } from "@/components/ui/motion";

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: "Complete Lateral Ecosystem",
    description:
      "Connectors, rubber grommets, take-offs, end caps, punches, emitter stakes, and black Ghadi pipes curated in one place.",
  },
  {
    icon: SlidersHorizontal,
    title: "Configurable Specifications",
    description:
      "Select exact pipe diameters, sizes, roll lengths, and packaging units tailored to your irrigation layout.",
  },
  {
    icon: PackageCheck,
    title: "Multi-Unit Requirement Planning",
    description:
      "Combine items in pieces, packets, boxes, or pipe rolls into a single structured requirement list before submitting.",
  },
  {
    icon: CheckCircle2,
    title: "Direct Supply Coordination",
    description:
      "Every enquiry is logged with a unique reference number and routed directly to the DishaEnterprises desk.",
  },
];

export function BusinessHighlightsSection() {
  return (
    <section className="border-b border-[#dce5d7] bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.title} delay={idx * 0.05}>
                <div className="flex h-full flex-col rounded-2xl border border-[#edf3e8] bg-[#F8FAF5] p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173F2B] text-[#B7D96B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-[#173F2B]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5b675d]">
                    {item.description}
                  </p>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
