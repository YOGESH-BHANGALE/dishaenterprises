import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CataloguePagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (targetPage: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Catalogue pages"
      className="flex flex-wrap items-center justify-center gap-2 pt-4"
    >
      {page > 1 && (
        <Button variant="outline" asChild>
          <Link href={buildHref(page - 1)}>Previous</Link>
        </Button>
      )}
      {Array.from({ length: totalPages }).map((_, idx) => {
        const num = idx + 1;
        return (
          <Button
            key={num}
            variant={num === page ? "default" : "outline"}
            size="sm"
            asChild
          >
            <Link
              href={buildHref(num)}
              aria-current={num === page ? "page" : undefined}
            >
              {num}
            </Link>
          </Button>
        );
      })}
      {page < totalPages && (
        <Button variant="outline" asChild>
          <Link href={buildHref(page + 1)}>Next</Link>
        </Button>
      )}
    </nav>
  );
}
