import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabasePublicConfigured } from "@/config/env";

export async function POST() {
  try {
    if (isSupabasePublicConfigured()) {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.signOut();
      // The session cookie is kept when this fails, so the owner must be told.
      if (error) throw error;
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[auth] sign-out failed:", error);
    return NextResponse.json(
      { error: "Could not sign out. Please try again." },
      { status: 500 }
    );
  }
}
