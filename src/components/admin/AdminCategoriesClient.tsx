"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Edit3, FolderTree, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { CategoryEntity } from "@/models/category.model";
import { slugify } from "@/lib/utils/slug";
import {
  IMAGE_SRC_HELP,
  isAllowedImageSrc,
  NETWORK_ERROR_MESSAGE,
  toSlugDraft,
  uploadAdminImage,
} from "@/components/admin/admin-form-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Same order as the server: sort order, then name.
function byDisplayOrder(a: CategoryEntity, b: CategoryEntity) {
  return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);
}

export function AdminCategoriesClient({
  initialCategories,
}: {
  initialCategories: CategoryEntity[];
}) {
  const router = useRouter();
  const [categories, setCategories] =
    useState<CategoryEntity[]>(initialCategories);
  // The page stays mounted between visits, so take newer data from the server.
  const [syncedCategories, setSyncedCategories] = useState(initialCategories);
  if (syncedCategories !== initialCategories) {
    setSyncedCategories(initialCategories);
    setCategories(initialCategories);
  }
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryEntity | null>(null);
  const [deleting, setDeleting] = useState<CategoryEntity | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  // One form is reused for every category. This number tells a finished upload or
  // save whether the form it started from is still the one on screen.
  const formSession = useRef(0);

  const openModal = (category: CategoryEntity | null) => {
    formSession.current += 1;
    setEditing(category);
    if (category) {
      setName(category.name);
      setSlug(category.slug);
      setDescription(category.description ?? "");
      setImageUrl(category.imageUrl ?? "");
      setSortOrder(category.sortOrder);
      setIsActive(category.isActive);
    } else {
      setName("");
      setSlug("");
      setDescription("");
      setImageUrl("");
      setSortOrder(categories.length + 1);
      setIsActive(true);
    }
    setDialogOpen(true);
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file) return;
    const session = formSession.current;
    setUploading(true);
    const result = await uploadAdminImage(file, "categories");
    setUploading(false);
    if (session !== formSession.current) return;
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setImageUrl(result.url);
    toast.success("Category image uploaded");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUrl.trim() && !isAllowedImageSrc(imageUrl.trim())) {
      toast.error(`This image address will not load on the site. ${IMAGE_SRC_HELP}`);
      return;
    }
    const session = formSession.current;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slugify(slug) || slugify(name),
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      const isEdit = Boolean(editing);
      const res = await fetch(
        isEdit
          ? `/api/admin/categories/${editing!.id}`
          : "/api/admin/categories",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        item?: CategoryEntity;
        error?: string;
      };
      if (!res.ok || !data.item) {
        toast.error(data.error || "Failed to save category");
        return;
      }
      setCategories((prev) =>
        (isEdit
          ? prev.map((c) =>
              c.id === data.item!.id
                ? // The reply to an update has no product count.
                  { ...data.item!, productCount: c.productCount }
                : c
            )
          : [...prev, data.item!]
        ).sort(byDisplayOrder)
      );
      toast.success(isEdit ? "Category updated" : "Category created");
      if (session === formSession.current) setDialogOpen(false);
      router.refresh();
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (category: CategoryEntity, next: boolean) => {
    try {
      const res = await fetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: next }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        item?: CategoryEntity;
        error?: string;
      };
      if (!res.ok || !data.item) {
        toast.error(data.error || "Update failed");
        return;
      }
      setCategories((prev) =>
        prev.map((c) =>
          c.id === category.id
            ? { ...data.item!, productCount: c.productCount }
            : c
        )
      );
      toast.success("Category status updated");
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/categories/${deleting.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(
          data.error ||
            "Category could not be deleted. Reassign or remove linked products first."
        );
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== deleting.id));
      toast.success("Category deleted");
      router.refresh();
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173F2B] sm:text-3xl">
            Category Management
          </h1>
          <p className="mt-1 text-sm text-[#5b675d]">
            Control category ordering, imagery, descriptions, and active status
            dynamically across the storefront.
          </p>
        </div>
        <Button onClick={() => openModal(null)}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#dce5d7] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#5b675d]">
              <tr>
                <th className="px-5 py-3.5">Order</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Slug</th>
                <th className="px-5 py-3.5">Products</th>
                <th className="px-5 py-3.5">Active</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf3e8]">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#F8FAF5]/50">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#173F2B]">
                    #{cat.sortOrder}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#dce5d7] bg-[#F3F7F0]">
                        {cat.imageUrl ? (
                          <Image
                            src={cat.imageUrl}
                            alt={cat.name}
                            fill
                            sizes="48px"
                            unoptimized={!isAllowedImageSrc(cat.imageUrl)}
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                            <FolderTree className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-[#173F2B]">
                          {cat.name}
                        </div>
                        {cat.description && (
                          <div className="max-w-xs truncate text-xs text-[#5b675d]">
                            {cat.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#5b675d]">
                    {cat.slug}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant="secondary">
                      {cat.productCount ?? 0} product
                      {(cat.productCount ?? 0) === 1 ? "" : "s"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Switch
                      checked={cat.isActive}
                      onCheckedChange={(checked) =>
                        handleToggleActive(cat, checked)
                      }
                      aria-label={`Toggle active for ${cat.name}`}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openModal(cat)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleting(cat)}
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="sm:max-w-lg"
          // A click outside, including on an error message, would discard the form.
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit Category: ${editing.name}` : "Create Category"}
            </DialogTitle>
            <DialogDescription>
              Configure category visibility, ordering, description, and display
              image.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name *</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  // Follow the name only until the slug is edited by hand.
                  if (!editing && slug === slugify(name)) {
                    setSlug(slugify(e.target.value));
                  }
                }}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">Slug *</Label>
                <Input
                  id="cat-slug"
                  value={slug}
                  onChange={(e) => setSlug(toSlugDraft(e.target.value))}
                  onBlur={() => setSlug(slugify(slug))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-order">Sort Order</Label>
                <Input
                  id="cat-order"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="cat-img">Category Image URL</Label>
                <label className="relative inline-flex cursor-pointer items-center gap-1.5 rounded text-xs font-semibold text-[#2E7D50] hover:underline focus-within:ring-2 focus-within:ring-[#2E7D50]">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload to Storage
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      // Cleared so that choosing the same file again still fires.
                      e.target.value = "";
                      void handleUploadImage(file);
                    }}
                  />
                </label>
              </div>
              <Input
                id="cat-img"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/cat-black-ghadi-pipe.jpg"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#dce5d7] bg-[#F8FAF5] px-4 py-3">
              <span className="text-sm font-bold text-[#173F2B]">
                Active Category
              </span>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                aria-label="Active Category"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleting?.name}&rdquo;?
              Categories with linked products cannot be deleted until products are
              moved or removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Delete Category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
