"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function signOutAction() {
  const supabase = await createClient();
  // Local scope: sign out this device only, without revoking every session.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
