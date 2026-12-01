import type { Metadata } from "next";
import { Link2Off } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { JoinInvite } from "@/components/join-invite";
import { getServerTranslator } from "@/lib/i18n-server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";
import type { InvitePreview } from "@/lib/types";

type InvitePageProps = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return { title: t("Invitación", "Invite") };
}

/**
 * /unirse/<code>: the invite link. Signed-out visitors are sent through
 * login/sign-up by proxy.ts and come back here afterwards.
 */
export default async function InvitePage({ params }: InvitePageProps) {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  const { code } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("preview_group_by_code", { p_code: code });
  const preview = data as InvitePreview | null;

  if (preview?.is_member) {
    redirect(`/grupos/${preview.group_id}`);
  }

  if (!preview) {
    return (
      <div className="empty-groups invite-invalid">
        <Link2Off size={36} />
        <h2>{t("Esta invitación ya no vale", "This invite no longer works")}</h2>
        <p>
          {t(
            "Puede que hayan cambiado el código del grupo. Pide un enlace nuevo.",
            "The group's code may have changed. Ask for a new link."
          )}
        </p>
        <Link href="/" className="secondary-button compact-button">
          {t("Ir a mis grupos", "Go to my groups")}
        </Link>
      </div>
    );
  }

  return <JoinInvite code={code} preview={preview} />;
}
