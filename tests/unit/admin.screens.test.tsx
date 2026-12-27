import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";
import { AdminEnquiriesClient } from "@/components/admin/AdminEnquiriesClient";
import { AdminEnquiryDetailClient } from "@/components/admin/AdminEnquiryDetailClient";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { ProductFormDialog } from "@/components/admin/ProductFormDialog";
import { NETWORK_ERROR_MESSAGE } from "@/components/admin/admin-form-utils";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";
import type { CategoryEntity } from "@/models/category.model";
import type { InquiryEntity } from "@/models/inquiry.model";
import type { ProductEntity } from "@/models/product.model";

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), refresh: vi.fn() },
  search: "",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const fetchMock = vi.fn();

const category: CategoryEntity = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Grommet",
  slug: "grommet",
  description: null,
  imageUrl: null,
  sortOrder: 1,
  isActive: true,
  productCount: 4,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const product: ProductEntity = {
  id: "22222222-2222-4222-8222-222222222222",
  categoryId: null,
  category: null,
  name: "Loose Part",
  slug: "loose-part",
  sku: null,
  shortDescription: null,
  description: null,
  brand: "DishaEnterprises",
  images: [],
  specifications: [],
  variants: [],
  availableUnits: ["Pieces"],
  minimumOrderQuantity: null,
  colour: null,
  isFeatured: false,
  isActive: true,
  sortOrder: 0,
  seoTitle: null,
  seoDescription: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const inquiry: InquiryEntity = {
  id: "33333333-3333-4333-8333-333333333333",
  referenceNumber: "DE-20260101-AB12",
  customerName: "Ramesh",
  mobileNumber: "+919876543210",
  whatsappNumber: null,
  email: null,
  village: null,
  district: null,
  state: null,
  pincode: null,
  deliveryAddress: null,
  message: null,
  status: "New",
  adminNotes: null,
  items: [],
  notificationLogs: [],
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  nav.search = "";
});

function openProductForm(initialProduct: ProductEntity | null) {
  const onSaved = vi.fn();
  render(
    <ProductFormDialog
      open
      onOpenChange={vi.fn()}
      categories={[category]}
      initialProduct={initialProduct}
      onSaved={onSaved}
    />
  );
  return onSaved;
}

function sentBody(): Record<string, unknown> {
  return JSON.parse(fetchMock.mock.calls[0][1].body as string);
}

describe("product form", () => {
  it("keeps a product without a category uncategorised", async () => {
    fetchMock.mockResolvedValue(Response.json({ item: product }));
    const onSaved = openProductForm(product);
    fireEvent.click(screen.getByRole("button", { name: "Save Product Changes" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sentBody().categoryId).toBeNull();
  });

  it("refuses to drop a variant that has details but no label", () => {
    openProductForm({ ...product, variants: [{ id: "v1", label: "16 mm" }] });
    fireEvent.change(screen.getByLabelText("Variant 1 label"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Variant 1 diameter"), { target: { value: "63 mm" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Product Changes" }));
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Variant 1 needs a label"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not report success when the upload failed, and blocks Save meanwhile", async () => {
    let finish!: (res: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)));
    openProductForm(product);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    });
    const save = screen.getByRole("button", { name: "Save Product Changes" });
    await waitFor(() => expect(save).toBeDisabled());
    finish(new Response("Bad gateway", { status: 502 }));
    await waitFor(() => expect(save).toBeEnabled());
    expect(toast.error).toHaveBeenCalledWith("a.png: Image upload failed.");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("rejects an image address the site cannot load", () => {
    openProductForm(product);
    fireEvent.change(screen.getByLabelText("Image URL or path"), {
      target: { value: "https://example.com/a.jpg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add URL" }));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByLabelText("Remove image 1")).toBeNull();
  });

  it("keeps a slug that was edited by hand when the name changes", () => {
    openProductForm(null);
    const name = screen.getByLabelText("Product Name *");
    const slug = screen.getByLabelText("URL Slug *");
    fireEvent.change(name, { target: { value: "Black Pipe" } });
    expect(slug).toHaveValue("black-pipe");
    fireEvent.change(slug, { target: { value: "ghadi-" } });
    expect(slug).toHaveValue("ghadi-");
    fireEvent.change(name, { target: { value: "Black Pipe 2" } });
    expect(slug).toHaveValue("ghadi-");
    fireEvent.blur(slug);
    expect(slug).toHaveValue("ghadi");
  });
});

describe("lists", () => {
  it("shows newer products from the server when the page is visited again", () => {
    const { rerender } = render(
      <AdminProductsClient initialProducts={[product]} categories={[category]} />
    );
    rerender(
      <AdminProductsClient
        initialProducts={[{ ...product, name: "Renamed Part" }]}
        categories={[category]}
      />
    );
    expect(screen.getByText("Renamed Part")).toBeInTheDocument();
  });

  it("tells the owner when a toggle could not reach the server", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<AdminProductsClient initialProducts={[product]} categories={[category]} />);
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(NETWORK_ERROR_MESSAGE));
  });

  it("keeps the product count of a category after it is toggled", async () => {
    const reply: Partial<CategoryEntity> = { ...category, isActive: false };
    delete reply.productCount;
    fetchMock.mockResolvedValue(Response.json({ item: reply }));
    render(<AdminCategoriesClient initialCategories={[category]} />);
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(screen.getByRole("switch")).not.toBeChecked());
    expect(screen.getByText("4 products")).toBeInTheDocument();
  });

  it("links to the next enquiry page and follows filters that change in the URL", () => {
    nav.search = "status=New";
    const props = {
      inquiries: [inquiry],
      total: 57,
      page: 1,
      totalPages: 2,
      initialSearch: "",
      initialStatus: "New",
      initialDateFrom: "",
      initialDateTo: "",
    };
    const { rerender } = render(<AdminEnquiriesClient {...props} />);
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/admin/enquiries?status=New&page=2"
    );
    rerender(<AdminEnquiriesClient {...props} initialStatus="all" initialSearch="Ramesh" />);
    expect(screen.getByLabelText("Search enquiries")).toHaveValue("Ramesh");
    expect(screen.getByLabelText("Filter by status")).toHaveTextContent("All Statuses");
  });
});

describe("enquiry detail", () => {
  const waUrl = "https://wa.me/919876543210?text=Hello";

  it("reports a retry that failed again", async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ notifications: { ownerEmail: { status: "failed" } } })
      )
      .mockResolvedValueOnce(Response.json({ item: inquiry }));
    render(<AdminEnquiryDetailClient initialInquiry={inquiry} waUrl={waUrl} />);
    expect(screen.getByText(/You must press Send/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry Notifications" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Still not delivered: owner email")
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("takes newer server data but keeps an unsaved note", () => {
    const { rerender } = render(
      <AdminEnquiryDetailClient initialInquiry={inquiry} waUrl={waUrl} />
    );
    const notes = screen.getByLabelText("Admin Follow-up Notes");
    fireEvent.change(notes, { target: { value: "Call on Monday" } });
    rerender(
      <AdminEnquiryDetailClient
        initialInquiry={{ ...inquiry, status: "Closed", adminNotes: "Old note" }}
        waUrl={waUrl}
      />
    );
    expect(screen.getByRole("combobox", { name: "Enquiry Status" })).toHaveTextContent("Closed");
    expect(notes).toHaveValue("Call on Monday");
  });
});

it("does not save settings with a half-filled value card", () => {
  render(
    <AdminSettingsClient
      initialSettings={{
        ...DEFAULT_SITE_SETTINGS,
        aboutValues: [{ title: "Quality", description: "" }],
      }}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Save Settings" }));
  expect(toast.error).toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});
