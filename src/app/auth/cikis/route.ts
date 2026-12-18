import { NextResponse } from "next/server";
import { authConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Çıkış: yalnızca POST (bir bağlantıyla istemeden çıkış yapılmasın). */
export async function POST(request: Request) {
  if (authConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
