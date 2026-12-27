import { Droplets } from "lucide-react";

export function AnnouncementBar({ text }: { text: string | null }) {
  if (!text?.trim()) return null;

  return (
    <div className="bg-[#173F2B] text-[#F8FAF5] border-b border-white/10">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium tracking-wide sm:px-6 lg:px-8">
        <Droplets className="h-3.5 w-3.5 shrink-0 text-[#B7D96B]" />
        <span>{text}</span>
      </div>
    </div>
  );
}
