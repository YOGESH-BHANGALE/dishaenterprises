import { NextResponse } from "next/server";
import {
  getNotificationConfigStatus,
  isSupabaseAdminConfigured,
  isSupabasePublicConfigured,
} from "@/config/env";

export async function GET() {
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
