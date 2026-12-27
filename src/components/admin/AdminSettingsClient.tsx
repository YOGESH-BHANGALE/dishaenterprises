"use client";

import { useState } from "react";
import { Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { AboutValueItem, SiteSettingsEntity } from "@/models/admin.model";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  IMAGE_SRC_HELP,
  isAllowedImageSrc,
  NETWORK_ERROR_MESSAGE,
  uploadAdminImage,
} from "@/components/admin/admin-form-utils";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SiteSettingsEntity;
}) {
  const [companyName, setCompanyName] = useState(initialSettings.companyName);
  const [logoUrl, setLogoUrl] = useState(initialSettings.logoUrl ?? "");
  const [announcementText, setAnnouncementText] = useState(
    initialSettings.announcementText ?? ""
  );
  const [contactNumber, setContactNumber] = useState(
    initialSettings.contactNumber ?? ""
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsappNumber ?? ""
  );
  const [email, setEmail] = useState(initialSettings.email ?? "");
  const [address, setAddress] = useState(initialSettings.address ?? "");
  const [city, setCity] = useState(initialSettings.city ?? "");
  const [state, setState] = useState(initialSettings.state ?? "");
  const [pincode, setPincode] = useState(initialSettings.pincode ?? "");
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState(
    initialSettings.googleMapsEmbedUrl ?? ""
  );
  const [businessHours, setBusinessHours] = useState(
    initialSettings.businessHours ?? ""
  );
  const [aboutIntro, setAboutIntro] = useState(
    initialSettings.aboutIntro ?? ""
  );
  const [aboutValues, setAboutValues] = useState<AboutValueItem[]>(
    initialSettings.aboutValues
  );
  const [socialLinks, setSocialLinks] = useState(initialSettings.socialLinks);
  const [footerContent, setFooterContent] = useState(
    initialSettings.footerContent ?? ""
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(true);
    const result = await uploadAdminImage(file, "brand");
    setUploadingLogo(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLogoUrl(result.url);
    toast.success("Logo uploaded. Press Save Settings to use it.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (logoUrl.trim() && !isAllowedImageSrc(logoUrl.trim())) {
      toast.error(`The logo address will not load on the site. ${IMAGE_SRC_HELP}`);
      return;
    }
    if (
      aboutValues.some(
        (v) => Boolean(v.title.trim()) !== Boolean(v.description.trim())
      )
    ) {
      toast.error(
        "Each business value card needs both a title and a description. Complete it or remove it."
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          logoUrl: logoUrl.trim() || null,
          announcementText: announcementText.trim() || null,
          contactNumber: contactNumber.trim() || null,
          whatsappNumber: whatsappNumber.trim() || null,
          email: email.trim() || "",
          address: address.trim() || null,
          city: city.trim() || null,
          state: state.trim() || null,
          pincode: pincode.trim() || null,
          googleMapsEmbedUrl: googleMapsEmbedUrl.trim() || "",
          businessHours: businessHours.trim() || null,
          aboutIntro: aboutIntro.trim() || null,
          aboutValues: aboutValues.filter(
            (v) => v.title.trim() && v.description.trim()
          ),
          socialLinks,
          footerContent: footerContent.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Failed to update settings");
        return;
      }
      toast.success("Website settings saved");
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173F2B] sm:text-3xl">
            Website Settings
          </h1>
          <p className="mt-1 text-sm text-[#5b675d]">
            Configure branding, verified contact details, business hours, Google
            Maps location, and About/Footer content.
          </p>
        </div>
        <Button type="submit" disabled={saving || uploadingLogo}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b border-[#edf3e8]">
          <CardTitle>Brand Identity &amp; Announcement</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-company">Company Name</Label>
            <Input
              id="set-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="set-logo">Logo URL</Label>
              <label className="relative inline-flex cursor-pointer items-center gap-1.5 rounded text-xs font-semibold text-[#2E7D50] hover:underline focus-within:ring-2 focus-within:ring-[#2E7D50]">
                {uploadingLogo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload Logo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  disabled={uploadingLogo}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    // Cleared so that choosing the same file again still fires.
                    e.target.value = "";
                    void handleUploadLogo(file);
                  }}
                />
              </label>
            </div>
            <Input
              id="set-logo"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="Optional logo image URL"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="set-announcement">Top Announcement Bar Text</Label>
            <Input
              id="set-announcement"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-[#edf3e8]">
          <CardTitle>Contact, Address &amp; Maps</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-phone">Contact Phone Number</Label>
            <Input
              id="set-phone"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-wa">WhatsApp Number</Label>
            <Input
              id="set-wa"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-email">Public Email Address</Label>
            <Input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-hours">Business Hours</Label>
            <Input
              id="set-hours"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="set-address">Street / Industrial Address</Label>
            <Input
              id="set-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-city">City / District</Label>
              <Input
                id="set-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-state">State</Label>
              <Input
                id="set-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-pin">PIN Code</Label>
              <Input
                id="set-pin"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="set-maps">
              Google Maps Embed URL (from Google Maps &rarr; Share &rarr; Embed)
            </Label>
            <Input
              id="set-maps"
              value={googleMapsEmbedUrl}
              onChange={(e) => setGoogleMapsEmbedUrl(e.target.value)}
              placeholder="https://www.google.com/maps/embed?pb=..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-[#edf3e8]">
          <CardTitle>About Us, Social Links &amp; Footer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="space-y-1.5">
            <Label htmlFor="set-about">About Us Introduction</Label>
            <Textarea
              id="set-about"
              rows={3}
              value={aboutIntro}
              onChange={(e) => setAboutIntro(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Business Value Pillars</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setAboutValues((prev) => [
                    ...prev,
                    { title: "", description: "" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Value Card
              </Button>
            </div>
            {aboutValues.map((val, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-2 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3 sm:flex-row"
              >
                <Input
                  aria-label={`Value ${idx + 1} title`}
                  placeholder="Title"
                  value={val.title}
                  onChange={(e) =>
                    setAboutValues((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, title: e.target.value } : item
                      )
                    )
                  }
                />
                <Input
                  aria-label={`Value ${idx + 1} description`}
                  placeholder="Description"
                  value={val.description}
                  onChange={(e) =>
                    setAboutValues((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, description: e.target.value }
                          : item
                      )
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setAboutValues((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remove value"
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-facebook">Facebook URL</Label>
              <Input
                id="set-facebook"
                value={socialLinks.facebook ?? ""}
                onChange={(e) =>
                  setSocialLinks((s) => ({ ...s, facebook: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-instagram">Instagram URL</Label>
              <Input
                id="set-instagram"
                value={socialLinks.instagram ?? ""}
                onChange={(e) =>
                  setSocialLinks((s) => ({ ...s, instagram: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-youtube">YouTube URL</Label>
              <Input
                id="set-youtube"
                value={socialLinks.youtube ?? ""}
                onChange={(e) =>
                  setSocialLinks((s) => ({ ...s, youtube: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-linkedin">LinkedIn URL</Label>
              <Input
                id="set-linkedin"
                value={socialLinks.linkedin ?? ""}
                onChange={(e) =>
                  setSocialLinks((s) => ({ ...s, linkedin: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-footer">Footer Summary Copy</Label>
            <Textarea
              id="set-footer"
              rows={2}
              value={footerContent}
              onChange={(e) => setFooterContent(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
