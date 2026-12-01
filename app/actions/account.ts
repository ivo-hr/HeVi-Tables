"use server";

import { getServerTranslator } from "@/lib/i18n-server";
import { requireUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const CONFIRM_WORDS = ["BORRAR", "DELETE"];

export async function deleteAccountAction(formData: FormData): Promise<ActionResult> {
  const { t } = await getServerTranslator();
  const confirmation = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (!CONFIRM_WORDS.includes(confirmation)) {
    return { ok: false, message: t("Escribe BORRAR para confirmar.", "Type DELETE to confirm.") };
  }

  const { supabase, user } = await requireUser();

  // Profile photos are private to the account, so they go first. Table covers
  // and evidence stay: they belong to entries other people still see.
  const { data: avatarFiles } = await supabase.storage.from("avatars").list(user.id);
  if (avatarFiles?.length) {
    await supabase.storage
      .from("avatars")
      .remove(avatarFiles.map((file) => `${user.id}/${file.name}`));
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return { ok: false, message: t("No se ha podido borrar la cuenta.", "Couldn't delete the account.") };
  }

  await supabase.auth.signOut({ scope: "local" });
  return { ok: true, redirectTo: "/login" };
}
