import { authService } from "@/services/auth.service";
import { categoryController } from "@/controllers/category.controller";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";

export default async function AdminCategoriesPage() {
  await authService.requireAdminPage();
  const categories = await categoryController.getAdminCategories();
  return <AdminCategoriesClient initialCategories={categories} />;
}
