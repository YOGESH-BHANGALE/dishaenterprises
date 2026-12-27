import { authService } from "@/services/auth.service";
import { adminController } from "@/controllers/admin.controller";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export default async function AdminSettingsPage() {
  await authService.requireAdminPage();
  const settings = await adminController.getAdminSiteSettings();
  // The form stays mounted between visits, so the key reloads it once the saved row changes.
  return (
    <AdminSettingsClient key={settings.updatedAt} initialSettings={settings} />
  );
}
