import { connection, NextResponse } from "next/server";
import {
  getNotificationConfigStatus,
  isSupabaseAdminConfigured,
  isSupabasePublicConfigured,
} from "@/config/env";

export async function GET() {
  // Without this the route is prerendered and keeps reporting the build's settings.
  await connection();
  const notifications = getNotificationConfigStatus();
  return NextResponse.json({
    status: "ok",
    supabasePublicConfigured: isSupabasePublicConfigured(),
    supabaseAdminConfigured: isSupabaseAdminConfigured(),
    emailConfigured: notifications.resendConfigured,
    whatsappCloudConfigured: notifications.whatsappCloudConfigured,
    turnstileConfigured: notifications.turnstileConfigured,
  });
}
