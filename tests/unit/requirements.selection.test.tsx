import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  RequirementsProvider,
  useRequirements,
} from "@/hooks/useRequirements";
import { EnquiryFormClient } from "@/components/enquiry/EnquiryFormClient";
import { MobileStickyRequirementBar } from "@/components/layout/MobileStickyRequirementBar";

const navigation = vi.hoisted(() => ({ pathname: "/enquiry", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push }),
}));

const STORAGE_KEY = "disha_enterprises_requirements_v1";

const ghadiPipe = {
  productId: "550e8400-e29b-41d4-a716-446655440002",
  productSlug: "black-ghadi-pipe-lay-flat",
  productName: "Black Ghadi Pipe",
  categoryName: "Black Ghadi Pipe",
  imageUrl: null,
  variantId: "ghadi-3in-black",
  variantLabel: "3 Inch (90 mm) — Black",
  quantity: 100,
  unit: "Rolls",
  moq: 100,
};

function renderStore() {
  return renderHook(() => useRequirements(), { wrapper: RequirementsProvider });
}

describe("Multi-product requirement selection", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("adds multiple products, merges matching variant+unit keys, enforces MOQ on updates, and persists", () => {
    const { result } = renderHook(() => useRequirements(), {
      wrapper: RequirementsProvider,
    });

    act(() => {
      result.current.addRequirement({
        productId: "prod-1",
        productSlug: "barbed-tee-connector",
        productName: "Barbed Tee Connector",
        categoryName: "Connectors & Fittings",
        imageUrl: "/images/cat-connectors-fittings.jpg",
        variantId: "tee-16mm",
        variantLabel: "16 mm",
        quantity: 100,
        unit: "Pieces",
        moq: 100,
      });

      result.current.addRequirement({
        productId: "prod-2",
        productSlug: "black-ghadi-pipe-lay-flat",
        productName: "Black Ghadi Pipe",
        categoryName: "Black Ghadi Pipe",
        imageUrl: "/images/cat-black-ghadi-pipe.jpg",
        variantId: "ghadi-3in-black",
        variantLabel: "3 Inch (90 mm) — Black",
        quantity: 10,
        unit: "Rolls",
        moq: 5,
      });
    });

    expect(result.current.items).toHaveLength(2);
    expect(result.current.totalLineItems).toBe(2);

    // Adding the same product + variant + unit accumulates quantity
    act(() => {
      result.current.addRequirement({
        productId: "prod-1",
        productSlug: "barbed-tee-connector",
        productName: "Barbed Tee Connector",
        categoryName: "Connectors & Fittings",
        imageUrl: "/images/cat-connectors-fittings.jpg",
        variantId: "tee-16mm",
        variantLabel: "16 mm",
        quantity: 50,
        unit: "Pieces",
        moq: 100,
      });
    });

    expect(result.current.items).toHaveLength(2);
    expect(result.current.items[0].quantity).toBe(150);

    // Trying to update quantity below MOQ clamps to MOQ
    act(() => {
      result.current.updateQuantity(result.current.items[0].key, 20);
    });
    expect(result.current.items[0].quantity).toBe(100);

    // Removing second item leaves 1 item persisted in localStorage
    act(() => {
      result.current.removeRequirement(result.current.items[1].key);
    });
    expect(result.current.items).toHaveLength(1);
    expect(
      JSON.parse(
        window.localStorage.getItem("disha_enterprises_requirements_v1") || "[]"
      )
    ).toHaveLength(1);
  });
});

describe("Requirement list storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("keeps the same variant on separate lines when the notes differ", () => {
    const { result } = renderStore();

    act(() => {
      result.current.addRequirement({ ...ghadiPipe, itemNote: "100 m rolls" });
      result.current.addRequirement({ ...ghadiPipe, itemNote: "50 m rolls" });
      result.current.addRequirement({ ...ghadiPipe, itemNote: "50 m rolls" });
    });

    expect(
      result.current.items.map((item) => [item.itemNote, item.quantity])
    ).toEqual([
      ["100 m rolls", 100],
      ["50 m rolls", 200],
    ]);
    expect(new Set(result.current.items.map((item) => item.key)).size).toBe(2);
  });

  it("drops unusable stored entries instead of crashing", () => {
    const usable = { ...ghadiPipe, key: "stored-key-1" };
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([null, "text", { key: "old" }, { ...usable, quantity: "x" }, usable])
    );
    const { result } = renderStore();
    expect(result.current.items).toEqual([usable]);

    act(() => result.current.addRequirement(ghadiPipe));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(200);
  });

  it("keeps added products when the browser refuses to store them", () => {
    const { result } = renderStore();
    const setItem = vi
      .spyOn(window.localStorage, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      });

    act(() => result.current.addRequirement(ghadiPipe));
    expect(result.current.items).toHaveLength(1);

    // Storage works again: the next write persists the full list
    setItem.mockRestore();
    act(() => result.current.updateQuantity(result.current.items[0].key, 300));
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]")[0].quantity
    ).toBe(300);
  });
});

describe("Enquiry form", () => {
  const fetchMock = vi.fn();

  const seedList = (item: Record<string, unknown> = {}) =>
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { ...ghadiPipe, key: "stored-key-1", ...item },
      ])
    );
  const renderForm = () =>
    render(
      <RequirementsProvider>
        <EnquiryFormClient catalogProducts={[]} />
        <MobileStickyRequirementBar />
      </RequirementsProvider>
    );
  const fillContact = () => {
    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Ramesh Patel" },
    });
    fireEvent.change(screen.getByLabelText(/^Mobile Number/), {
      target: { value: "9876543210" },
    });
  };
  const submit = () =>
    fireEvent.click(screen.getByRole("button", { name: /Submit Enquiry/ }));
  const saved = (referenceNumber: string) =>
    new Response(JSON.stringify({ success: true, referenceNumber }), {
      status: 201,
    });
  const sentBody = (call: number) =>
    JSON.parse(fetchMock.mock.calls[call][1].body);

  beforeEach(() => {
    window.localStorage.clear();
    navigation.pathname = "/enquiry";
    navigation.push.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    seedList();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("reuses the idempotency key only to retry an identical enquiry", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(saved("DE-1"))
      .mockResolvedValueOnce(saved("DE-2"));
    renderForm();
    fillContact();

    submit();
    await screen.findByText(/Network error while submitting/);
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Ramesh Patel");
    expect(screen.getByText("Black Ghadi Pipe")).toBeInTheDocument();

    submit();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await screen.findByText(/Network error while submitting/);
    expect(sentBody(1).idempotencyKey).toBe(sentBody(0).idempotencyKey);

    // Editing the list makes it a different enquiry
    fireEvent.change(screen.getByLabelText("Quantity for Black Ghadi Pipe"), {
      target: { value: "250" },
    });
    submit();
    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith("/enquiry/success?ref=DE-1")
    );
    expect(sentBody(2).items[0].quantity).toBe(250);
    expect(sentBody(2).idempotencyKey).not.toBe(sentBody(0).idempotencyKey);

    // The page stays mounted, so it must be ready for a new enquiry
    await waitFor(() =>
      expect(screen.getByLabelText(/Full Name/)).toHaveValue("")
    );
    expect(screen.getByText("No Products Selected Yet")).toBeInTheDocument();
    expect(screen.queryByText(/add at least one product/)).toBeNull();

    // The same enquiry sent again on purpose is still a new enquiry
    act(() => {
      seedList({ quantity: 250 });
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: STORAGE_KEY,
          newValue: window.localStorage.getItem(STORAGE_KEY),
        })
      );
    });
    fillContact();
    submit();
    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith("/enquiry/success?ref=DE-2")
    );
    expect(sentBody(3).items).toEqual(sentBody(2).items);
    expect(sentBody(3).idempotencyKey).not.toBe(sentBody(2).idempotencyKey);
  });

  it("sends one request when the form is submitted twice at once", async () => {
    fetchMock.mockResolvedValue(saved("DE-1"));
    const { container } = renderForm();
    fillContact();
    const formElement = container.querySelector("form")!;
    fireEvent.submit(formElement);
    fireEvent.submit(formElement);
    await waitFor(() => expect(navigation.push).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows the server's error and keeps the enquiry", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Too many enquiry submissions." }), {
        status: 429,
      })
    );
    renderForm();
    fillContact();
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many enquiry submissions."
    );
    expect(screen.getByLabelText(/^Mobile Number/)).toHaveValue("9876543210");
    expect(screen.getByText("Black Ghadi Pipe")).toBeInTheDocument();
  });

  it("explains why a product or message blocks the submit", async () => {
    seedList({ itemNote: "x".repeat(401) });
    renderForm();
    fillContact();
    fireEvent.change(screen.getByLabelText(/General Requirement Message/), {
      target: { value: "x".repeat(1501) },
    });
    submit();
    expect(
      await screen.findByText(/Item note must be under 400 characters/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Message cannot exceed 1500 characters/)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lets a quantity above the minimum be typed digit by digit", () => {
    renderForm();
    const quantity = screen.getByLabelText("Quantity for Black Ghadi Pipe");

    for (const text of ["", "2", "25", "250"]) {
      fireEvent.change(quantity, { target: { value: text } });
      expect(quantity).toHaveValue(text === "" ? null : Number(text));
    }
    fireEvent.blur(quantity);
    expect(quantity).toHaveValue(250);

    // Below the minimum is raised when leaving the field
    fireEvent.change(quantity, { target: { value: "20" } });
    fireEvent.blur(quantity);
    expect(quantity).toHaveValue(100);

    // The buttons win over an unfinished draft
    fireEvent.change(quantity, { target: { value: "5" } });
    fireEvent.click(screen.getByLabelText("Increase item quantity"));
    expect(quantity).toHaveValue(101);
  });

  it("hides the mobile bar on the enquiry page only", () => {
    renderForm();
    expect(screen.queryByText(/Tap to review list/)).toBeNull();
    cleanup();
    navigation.pathname = "/products";
    renderForm();
    expect(screen.getByText(/Tap to review list/)).toBeInTheDocument();
  });
});
