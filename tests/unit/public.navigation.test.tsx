import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CatalogueFilterBar } from "@/components/products/CatalogueFilterBar";
import { CataloguePagination } from "@/components/products/CataloguePagination";
import { getPublicSocialLinks } from "@/components/layout/social-links";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams("search=grommet&page=3"),
}));

describe("Catalogue filter bar", () => {
  beforeEach(() => push.mockClear());

  it("follows the URL when the search changes while it stays mounted", () => {
    const { rerender } = render(<CatalogueFilterBar initialSearch="grommet" />);
    const input = screen.getByLabelText("Search products");
    expect(input).toHaveValue("grommet");

    rerender(<CatalogueFilterBar initialSearch="" />);
    expect(input).toHaveValue("");
  });

  it("keeps text being typed and returns to page 1 on a new search", () => {
    const { rerender } = render(<CatalogueFilterBar initialSearch="grommet" />);
    const input = screen.getByLabelText("Search products");

    fireEvent.change(input, { target: { value: "end cap" } });
    rerender(<CatalogueFilterBar initialSearch="grommet" />);
    expect(input).toHaveValue("end cap");

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(push).toHaveBeenCalledWith("/products?search=end+cap");
  });
});

describe("Catalogue pagination", () => {
  const buildHref = (page: number) => `/products/grommet?page=${page}`;

  it("links to every page of a category larger than one page", () => {
    render(<CataloguePagination page={2} totalPages={3} buildHref={buildHref} />);
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/products/grommet?page=1"
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/products/grommet?page=3"
    );
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("renders nothing for a single page", () => {
    const { container } = render(
      <CataloguePagination page={1} totalPages={1} buildHref={buildHref} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Public social links", () => {
  it("shows configured links, completes missing schemes and drops unsafe values", () => {
    expect(
      getPublicSocialLinks({
        facebook: "facebook.com/disha",
        instagram: "https://www.instagram.com/disha",
        youtube: "javascript:alert(1)",
        linkedin: "",
      })
    ).toEqual([
      { label: "Facebook", href: "https://facebook.com/disha" },
      { label: "Instagram", href: "https://www.instagram.com/disha" },
    ]);
  });
});
