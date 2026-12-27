"use client";

import { Suspense, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageSquare,
  Info,
} from "lucide-react";
import { LAST_ENQUIRY_RECEIPT_KEY } from "@/components/enquiry/EnquiryFormClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ReceiptPayload {
  referenceNumber: string;
  submittedAt?: string;
  customerName?: string;
  mobileNumber?: string;
  itemsCount?: number;
  notifications?: {
    ownerEmail: string;
    customerEmail: string;
    ownerWhatsApp: string;
  };
  fallbackWhatsAppUrl?: string | null;
}

const noopSubscribe = () => () => {};

function getReceiptSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(LAST_ENQUIRY_RECEIPT_KEY) ?? "";
  } catch {
    return "";
  }
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const refFromUrl = searchParams.get("ref") || "";
  const rawReceipt = useSyncExternalStore(
    noopSubscribe,
    getReceiptSnapshot,
    () => ""
  );

  const receipt = useMemo<ReceiptPayload | null>(() => {
    if (!rawReceipt) return null;
    try {
      const parsed = JSON.parse(rawReceipt) as ReceiptPayload;
      if (!refFromUrl || parsed.referenceNumber === refFromUrl) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [rawReceipt, refFromUrl]);

  const referenceNumber =
    receipt?.referenceNumber || refFromUrl || "Submitted";

  const whatsappAutoSent = receipt?.notifications?.ownerWhatsApp === "sent";
  const emailAutoSent = receipt?.notifications?.ownerEmail === "sent";

  return (
    <div className="bg-[#F8FAF5] py-14 md:py-20">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <Card className="overflow-hidden border-[#dce5d7]">
          <div className="bg-[#173F2B] px-6 py-8 text-center text-white sm:px-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B7D96B] text-[#173F2B]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Requirement Enquiry Saved
            </h1>
            <p className="mt-2 text-sm text-[#dceadd]">
              Your component list has been recorded securely in our system.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 font-mono text-base font-bold text-[#B7D96B]">
              Reference ID: {referenceNumber}
            </div>
          </div>

          <CardContent className="space-y-6 p-6 sm:p-8">
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#5b675d]">
                Notification Delivery Status
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#173F2B]">
                      <Mail className="h-3.5 w-3.5" />
                      Owner Email Alert
                    </span>
                    <Badge
                      variant={emailAutoSent ? "success" : "secondary"}
                      className="text-[11px]"
                    >
                      {emailAutoSent
                        ? "Sent"
                        : receipt?.notifications?.ownerEmail === "failed"
                          ? "Logged (Retry Available)"
                          : "Saved in Portal"}
                    </Badge>
                  </div>
                </div>

                <div className="rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#173F2B]">
                      <MessageSquare className="h-3.5 w-3.5" />
                      Owner WhatsApp API
                    </span>
                    <Badge
                      variant={whatsappAutoSent ? "success" : "secondary"}
                      className="text-[11px]"
                    >
                      {whatsappAutoSent
                        ? "Sent Automatically"
                        : "Manual Follow-up"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {receipt?.fallbackWhatsAppUrl && (
              <div className="space-y-3 rounded-2xl border border-[#cdd9c7] bg-[#edf3e8]/60 p-5">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#2E7D50]" />
                  <div className="text-xs leading-relaxed text-[#202820]">
                    <strong>Optional WhatsApp Follow-Up:</strong> You can also
                    open a prefilled WhatsApp message with your reference ID and
                    items to send directly to DishaEnterprises.{" "}
                    <span className="text-[#5b675d]">
                      (Click-to-chat opens WhatsApp with your draft — you must
                      press Send in WhatsApp to deliver the message.)
                    </span>
                  </div>
                </div>
                <Button variant="secondary" asChild className="w-full">
                  <a
                    href={receipt.fallbackWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Open WhatsApp with Prefilled Summary
                  </a>
                </Button>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-[#edf3e8] pt-5 sm:flex-row">
              <Button variant="outline" asChild className="flex-1">
                <Link href="/products">Browse More Products</Link>
              </Button>
              <Button asChild className="flex-1">
                <Link href="/">
                  Back to Home
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function EnquirySuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-[#5b675d]">
          Loading enquiry receipt...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
