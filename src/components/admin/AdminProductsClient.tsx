"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Edit3, Package, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { CategoryEntity } from "@/models/category.model";
import type { ProductEntity } from "@/models/product.model";
import { ProductFormDialog } from "@/components/admin/ProductFormDialog";
import {
  isAllowedImageSrc,
  NETWORK_ERROR_MESSAGE,
} from "@/components/admin/admin-form-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export function AdminProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: ProductEntity[];
  categories: CategoryEntity[];
}) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductEntity[]>(initialProducts);
  // The page stays mounted between visits. Without this, Edit would open an old
  // copy of a product and Save would write that copy over newer data.
  const [syncedProducts, setSyncedProducts] = useState(initialProducts);
  if (syncedProducts !== initialProducts) {
    setSyncedProducts(initialProducts);
    setProducts(initialProducts);
  }
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductEntity | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<ProductEntity | null>(null);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter === "active" && !p.isActive) return false;
      if (statusFilter === "inactive" && p.isActive) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          (p.sku ?? "").toLowerCase().includes(q) ||
          (p.category?.name ?? "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [products, categoryFilter, statusFilter, search]);

  const handleToggleFlag = async (
    product: ProductEntity,
    field: "isActive" | "isFeatured",
    nextValue: boolean
  ) => {
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        item?: ProductEntity;
        error?: string;
      };
      if (!res.ok || !data.item) {
        toast.error(data.error || "Update failed");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.item! : p))
      );
      toast.success("Product updated");
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    try {
      const res = await fetch(`/api/admin/products/${deletingProduct.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error || "Could not delete product");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      toast.success("Product deleted");
      router.refresh();
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setDeletingProduct(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173F2B] sm:text-3xl">
            Product Management
          </h1>
          <p className="mt-1 text-sm text-[#5b675d]">
            Add, edit, activate, or configure variants, specs, and images across
            all irrigation categories.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingProduct(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#dce5d7] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c897d]" />
          <Input
            aria-label="Search products"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger aria-label="Filter by category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-40">
          <Select
            value={statusFilter}
            onValueChange={(val) =>
              setStatusFilter(val as "all" | "active" | "inactive")
            }
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active Only</SelectItem>
              <SelectItem value="inactive">Inactive Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#dce5d7] bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5b675d]">
            No products matched the current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#5b675d]">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Variants</th>
                  <th className="px-5 py-3.5">Featured</th>
                  <th className="px-5 py-3.5">Active</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf3e8]">
                {filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-[#F8FAF5]/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#dce5d7] bg-[#F3F7F0]">
                          {product.images[0]?.url ? (
                            <Image
                              src={product.images[0].url}
                              alt={product.name}
                              fill
                              sizes="48px"
                              unoptimized={
                                !isAllowedImageSrc(product.images[0].url)
                              }
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-[#173F2B]">
                            {product.name}
                          </div>
                          <div className="text-xs text-[#5b675d]">
                            {product.sku ? `SKU: ${product.sku}` : product.slug}
                            {product.colour ? ` • ${product.colour}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {product.category ? (
                        <Badge variant="secondary">
                          {product.category.name}
                        </Badge>
                      ) : (
                        <span className="text-xs text-[#5b675d]">Uncategorized</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#5b675d]">
                      {product.variants.length} size
                      {product.variants.length === 1 ? "" : "s"}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleFlag(
                            product,
                            "isFeatured",
                            !product.isFeatured
                          )
                        }
                        aria-pressed={product.isFeatured}
                        aria-label={`Featured: ${product.name}`}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          product.isFeatured
                            ? "bg-[#B7D96B]/35 text-[#173F2B]"
                            : "bg-[#edf3e8] text-[#7c897d]"
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            product.isFeatured ? "fill-current" : ""
                          }`}
                        />
                        {product.isFeatured ? "Yes" : "No"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <Switch
                        checked={product.isActive}
                        onCheckedChange={(checked) =>
                          handleToggleFlag(product, "isActive", checked)
                        }
                        aria-label={`Toggle active status for ${product.name}`}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingProduct(product);
                            setDialogOpen(true);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeletingProduct(product)}
                          aria-label={`Delete ${product.name}`}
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
        )}
      </div>

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        initialProduct={editingProduct}
        onSaved={(saved, isEdit) => {
          setProducts((prev) =>
            isEdit
              ? prev.map((p) => (p.id === saved.id ? saved : p))
              : [saved, ...prev]
          );
          router.refresh();
        }}
      />

      <AlertDialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => {
          if (!open) setDeletingProduct(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deletingProduct?.name}
              &rdquo;? Existing historical enquiry item snapshots will remain
              preserved, but this product will be removed from your catalogue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              Delete Product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
