import { describe, expect, it, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  RequirementsProvider,
  useRequirements,
} from "@/hooks/useRequirements";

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
