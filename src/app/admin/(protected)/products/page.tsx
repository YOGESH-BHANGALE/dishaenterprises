import { authService } from "@/services/auth.service";
import { categoryController } from "@/controllers/category.controller";
import { productController } from "@/controllers/product.controller";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export default async function AdminProductsPage() {
  await authService.requireAdminPage();
  const [products, categories] = await Promise.all([
    productController.getAdminProducts(),
    categoryController.getAdminCategories(),
  ]);

  return (
    <AdminProductsClient initialProducts={products} categories={categories} />
  );
}
