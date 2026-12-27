"use client";

import { useState } from "react";
import type { ProductEntity } from "@/models/product.model";
import { ProductCard } from "@/components/products/ProductCard";
import { SelectForEnquiryModal } from "@/components/products/SelectForEnquiryModal";

export function ProductGridWithModal({
  products,
}: {
  products: ProductEntity[];
}) {
  const [selectedProduct, setSelectedProduct] = useState<ProductEntity | null>(
    null
  );

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onSelectForEnquiry={(item) => setSelectedProduct(item)}
          />
        ))}
      </div>

      <SelectForEnquiryModal
        product={selectedProduct}
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
      />
    </>
  );
}
