"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Minus,
  Package,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { ProductEntity } from "@/models/product.model";
import { INDIAN_STATES } from "@/lib/constants/irrigation";
import {
  enquirySubmissionSchema,
  type EnquirySubmissionInput,
} from "@/lib/validations/enquiry.schema";
import { useRequirements } from "@/hooks/useRequirements";
import { RequirementQuantityInput } from "@/components/enquiry/RequirementQuantityInput";
import { SelectForEnquiryModal } from "@/components/products/SelectForEnquiryModal";
import { EnquiryListSkeleton } from "@/components/skeletons/CatalogueSkeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const LAST_ENQUIRY_RECEIPT_KEY = "disha_last_enquiry_receipt_v1";

function createIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `de-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface EnquiryFormClientProps {
  catalogProducts: ProductEntity[];
  turnstileSiteKey?: string;
}

export function EnquiryFormClient({
  catalogProducts,
  turnstileSiteKey,
}: EnquiryFormClientProps) {
  const router = useRouter();
  const {
    items,
    hydrated,
    updateQuantity,
    updateItemNote,
    removeRequirement,
    clearRequirements,
  } = useRequirements();

  const [quickPickProduct, setQuickPickProduct] = useState<ProductEntity | null>(
    null
  );
  const [quickSelectedId, setQuickSelectedId] = useState<string>("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inFlightRef = useRef(false);
  const lastAttemptRef = useRef<{ payload: string; key: string } | null>(null);

  const form = useForm<EnquirySubmissionInput>({
    resolver: zodResolver(enquirySubmissionSchema) as never,
    defaultValues: {
      customerName: "",
      mobileNumber: "",
      sameAsMobile: true,
      whatsappNumber: "",
      email: "",
      village: "",
      district: "",
      state: "",
      pincode: "",
      deliveryAddress: "",
      message: "",
      items: [],
      website: "",
    },
  });

  const sameAsMobile = useWatch({ control: form.control, name: "sameAsMobile" });
  const selectedState = useWatch({ control: form.control, name: "state" });

  // Keep form items synchronized with requirement selection state
  useEffect(() => {
    if (!hydrated) return;
    form.setValue(
      "items",
      items.map((item) => ({
        productId: item.productId,
        productSlug: item.productSlug,
        productName: item.productName,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        variantDetails: item.variantDetails,
        quantity: item.quantity,
        unit: item.unit,
        moq: item.moq,
        itemNote: item.itemNote ?? "",
      })),
      { shouldValidate: form.formState.isSubmitted }
    );
  }, [items, hydrated, form]);

  const handleOpenQuickAdd = (productId: string) => {
    const found = catalogProducts.find((p) => p.id === productId);
    if (found) {
      setQuickPickProduct(found);
      setQuickSelectedId("");
    }
  };

  const getItemError = (index: number): string | undefined => {
    const itemErrors = form.formState.errors.items?.[index];
    if (!itemErrors) return undefined;
    return (
      itemErrors.quantity?.message ??
      itemErrors.itemNote?.message ??
      "This item could not be read. Please remove it and add it again."
    );
  };

  const onInvalid = (errors: FieldErrors<EnquirySubmissionInput>) => {
    if (errors.items) {
      toast.error(
        errors.items.message ??
          "Please correct the marked product in Selected Requirements."
      );
    } else if (errors.website && Object.keys(errors).length === 1) {
      // Autofill can fill the hidden anti-spam field, which the customer
      // cannot see or clear.
      form.setValue("website", "");
      toast.error("Please press Submit Enquiry once more to confirm.");
    } else {
      toast.error("Please correct the marked fields and submit again.");
    }
  };

  const onSubmit = async (values: EnquirySubmissionInput) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setServerError(null);
    setIsSubmitting(true);

    // The server answers a repeated key with the first saved enquiry, so a key
    // may only be reused to retry exactly the same enquiry.
    const payload = JSON.stringify(values);
    if (lastAttemptRef.current?.payload !== payload) {
      lastAttemptRef.current = { payload, key: createIdempotencyKey() };
    }

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          idempotencyKey: lastAttemptRef.current.key,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        success?: boolean;
        inquiryId?: string;
        referenceNumber?: string;
        submittedAt?: string;
        notifications?: {
          ownerEmail: string;
          customerEmail: string;
          ownerWhatsApp: string;
        };
        fallbackWhatsAppUrl?: string | null;
      };

      if (!response.ok || !data.referenceNumber) {
        const msg =
          data.error ||
          "Could not submit your enquiry right now. Please verify your inputs and retry.";
        setServerError(msg);
        toast.error(msg);
        return;
      }

      try {
        window.sessionStorage.setItem(
          LAST_ENQUIRY_RECEIPT_KEY,
          JSON.stringify({
            referenceNumber: data.referenceNumber,
            submittedAt: data.submittedAt,
            customerName: values.customerName,
            mobileNumber: values.mobileNumber,
            itemsCount: values.items.length,
            notifications: data.notifications,
            fallbackWhatsAppUrl: data.fallbackWhatsAppUrl ?? null,
          })
        );
      } catch {
        // Ignore storage restrictions
      }

      // This page stays mounted after navigation, so the next enquiry must not
      // start with this one's key, message or validation state.
      lastAttemptRef.current = null;
      form.reset();
      clearRequirements();
      toast.success(`Enquiry submitted! Reference: ${data.referenceNumber}`);
      router.push(
        `/enquiry/success?ref=${encodeURIComponent(data.referenceNumber)}`
      );
    } catch {
      const msg =
        "Network error while submitting enquiry. Your requirement list is preserved — please retry.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Selected Multi-Product Requirements */}
      <div className="space-y-6 lg:col-span-5">
        <Card>
          <CardHeader className="border-b border-[#edf3e8]">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Selected Requirements ({items.length})</CardTitle>
              <Link
                href="/products"
                className="text-xs font-bold text-[#2E7D50] hover:underline"
              >
                + Browse Catalogue
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {!hydrated ? (
              <EnquiryListSkeleton />
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cdd9c7] bg-[#F8FAF5] p-6 text-center space-y-3">
                <Package className="mx-auto h-9 w-9 text-[#2E7D50]" />
                <div className="text-sm font-bold text-[#173F2B]">
                  No Products Selected Yet
                </div>
                <p className="text-xs text-[#5b675d]">
                  Select irrigation components from the dropdown below or browse
                  our catalogue to build your requirement list.
                </p>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/products">
                    Explore Products
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {items.map((item, index) => {
                  const minQty = item.moq && item.moq > 0 ? item.moq : 1;
                  const itemError = getItemError(index);
                  return (
                    <div
                      key={item.key}
                      className="rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3.5 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#dce5d7] bg-white">
                          {item.imageUrl ? (
                            <Image
                              src={item.imageUrl}
                              alt={item.productName}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.productSlug}`}
                              className="text-sm font-bold text-[#173F2B] hover:underline"
                            >
                              {item.productName}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeRequirement(item.key)}
                              aria-label={`Remove ${item.productName}`}
                              className="rounded-md p-1 text-[#7c897d] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant="secondary" className="text-[11px]">
                              {item.variantLabel}
                            </Badge>
                            <Badge variant="outline" className="text-[11px]">
                              {item.unit}
                            </Badge>
                            {item.moq ? (
                              <span className="text-[11px] text-[#5b675d]">
                                MOQ: {item.moq}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#5b675d]">
                          Quantity ({item.unit})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={item.quantity <= minQty}
                            onClick={() =>
                              updateQuantity(
                                item.key,
                                Math.max(minQty, item.quantity - 1)
                              )
                            }
                            aria-label="Decrease item quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd9c7] bg-white text-[#173F2B] disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <RequirementQuantityInput
                            id={`item-qty-${item.key}`}
                            name={`item-qty-${item.key}`}
                            item={item}
                            onCommit={updateQuantity}
                            className="h-8 w-20 text-center text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.quantity + 1)
                            }
                            aria-label="Increase item quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd9c7] bg-white text-[#173F2B] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <Input
                        id={`item-note-${item.key}`}
                        name={`item-note-${item.key}`}
                        aria-label={`Optional requirement note for ${item.productName}`}
                        type="text"
                        maxLength={400}
                        placeholder="Optional requirement note for this item..."
                        value={item.itemNote ?? ""}
                        onChange={(e) =>
                          updateItemNote(item.key, e.target.value)
                        }
                        className="h-9 bg-white text-xs"
                      />
                      {itemError && (
                        <p className="text-xs font-semibold text-red-600" role="alert">
                          {itemError}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {catalogProducts.length > 0 && (
              <div className="border-t border-[#edf3e8] pt-4 space-y-2">
                <Label
                  htmlFor="quick-add-select"
                  className="text-xs uppercase tracking-wider text-[#5b675d]"
                >
                  Quick Add Another Component
                </Label>
                <Select
                  name="quickAddProduct"
                  value={quickSelectedId}
                  onValueChange={handleOpenQuickAdd}
                >
                  <SelectTrigger id="quick-add-select">
                    <SelectValue placeholder="Choose a product to add..." />
                  </SelectTrigger>
                  <SelectContent>
                    {catalogProducts.map((prod) => (
                      <SelectItem key={prod.id} value={prod.id}>
                        {prod.name}
                        {prod.category ? ` — ${prod.category.name}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {form.formState.errors.items?.message && (
              <p className="text-xs font-semibold text-red-600" role="alert">
                {form.formState.errors.items.message}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right: Customer Information & Submit Form */}
      <div className="lg:col-span-7">
        <Card>
          <CardHeader className="border-b border-[#edf3e8]">
            <CardTitle>Customer &amp; Delivery Location Details</CardTitle>
            <p className="text-sm text-[#5b675d]">
              Provide your contact and destination details to receive a
              consolidated quote from DishaEnterprises.
            </p>
          </CardHeader>
          <CardContent className="p-6">
            <form
              onSubmit={(event) =>
                form.handleSubmit(onSubmit, onInvalid)(event)
              }
              className="space-y-5"
            >
              {/* Honeypot anti-spam trap */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="website-field">Leave blank</label>
                <input
                  id="website-field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...form.register("website")}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="customerName">
                    Full Name <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    id="customerName"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    {...form.register("customerName")}
                  />
                  {form.formState.errors.customerName && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.customerName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mobileNumber">
                    Mobile Number <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    id="mobileNumber"
                    type="tel"
                    autoComplete="tel"
                    placeholder="10-digit Indian mobile number"
                    {...form.register("mobileNumber")}
                  />
                  {form.formState.errors.mobileNumber && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.mobileNumber.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#edf3e8] bg-[#F8FAF5] p-4 space-y-3">
                <label
                  htmlFor="sameAsMobile"
                  className="flex items-center gap-2.5 text-sm font-semibold text-[#173F2B] cursor-pointer"
                >
                  <input
                    id="sameAsMobile"
                    type="checkbox"
                    className="h-4 w-4 rounded border-[#cdd9c7] accent-[#173F2B]"
                    {...form.register("sameAsMobile")}
                  />
                  WhatsApp number is the same as my Mobile Number
                </label>

                {!sameAsMobile && (
                  <div className="space-y-1.5">
                    <Label htmlFor="whatsappNumber">
                      WhatsApp Number (Optional)
                    </Label>
                    <Input
                      id="whatsappNumber"
                      type="tel"
                      autoComplete="tel"
                      placeholder="10-digit WhatsApp number"
                      {...form.register("whatsappNumber")}
                    />
                    {form.formState.errors.whatsappNumber && (
                      <p className="text-xs font-medium text-red-600">
                        {form.formState.errors.whatsappNumber.message}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address (Optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="village">Village / Town</Label>
                  <Input
                    id="village"
                    placeholder="Village or town name"
                    {...form.register("village")}
                  />
                  {form.formState.errors.village && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.village.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="district">District</Label>
                  <Input
                    id="district"
                    placeholder="District"
                    {...form.register("district")}
                  />
                  {form.formState.errors.district && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.district.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="state">State</Label>
                  <Select
                    name="state"
                    value={selectedState || ""}
                    onValueChange={(val) => form.setValue("state", val)}
                  >
                    <SelectTrigger id="state">
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((stateName) => (
                        <SelectItem key={stateName} value={stateName}>
                          {stateName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pincode">PIN Code</Label>
                  <Input
                    id="pincode"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    placeholder="6-digit PIN"
                    {...form.register("pincode")}
                  />
                  {form.formState.errors.pincode && (
                    <p className="text-xs font-medium text-red-600">
                      {form.formState.errors.pincode.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deliveryAddress">
                  Delivery Address (Optional)
                </Label>
                <Textarea
                  id="deliveryAddress"
                  autoComplete="street-address"
                  rows={2}
                  placeholder="Shop / Farm / Transport landmark for delivery coordination"
                  {...form.register("deliveryAddress")}
                />
                {form.formState.errors.deliveryAddress && (
                  <p className="text-xs font-medium text-red-600">
                    {form.formState.errors.deliveryAddress.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="message">
                  General Requirement Message (Optional)
                </Label>
                <Textarea
                  id="message"
                  rows={3}
                  placeholder="Share preferred transport, timeline, custom Black Ghadi Pipe roll specs, or dealer queries..."
                  {...form.register("message")}
                />
                {form.formState.errors.message && (
                  <p className="text-xs font-medium text-red-600">
                    {form.formState.errors.message.message}
                  </p>
                )}
              </div>

              {turnstileSiteKey && (
                <div className="rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3 text-xs text-[#5b675d]">
                  Cloudflare Turnstile protection enabled.
                </div>
              )}

              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#edf3e8] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#5b675d]">
                  Submitting this form sends a quote enquiry only — no online
                  payment or commercial checkout occurs.
                </p>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting || !hydrated}
                  className="sm:min-w-[220px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting Enquiry...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Enquiry
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <SelectForEnquiryModal
        product={quickPickProduct}
        open={Boolean(quickPickProduct)}
        onOpenChange={(open) => {
          if (!open) setQuickPickProduct(null);
        }}
      />
    </div>
  );
}
