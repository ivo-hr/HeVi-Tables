"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Pencil, Save } from "lucide-react";
import { useRouter } from "next/navigation";

import { updateProfileAction } from "@/app/actions/profile";
import { useBlockingPending } from "@/components/busy-overlay";
import { Avatar } from "@/components/avatar";
import { ImageUploadField } from "@/components/image-upload-field";
import { useLanguage } from "@/components/language-provider";
import { Sheet } from "@/components/sheet";
import { INITIAL_ACTION_RESULT, type Profile } from "@/lib/types";

export function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved?: () => void }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [state, setState] = useState(INITIAL_ACTION_RESULT);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);

  return (
    <form
      className="profile-form"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (avatar) formData.set("avatar", avatar);
        startTransition(async () => {
          const result = await updateProfileAction(INITIAL_ACTION_RESULT, formData);
          setState(result);
          if (result.ok) {
            router.refresh();
            onSaved?.();
          }
        });
      }}
    >
      <div className="profile-avatar-block">
        <ImageUploadField
          initialUrl={profile.avatar_url}
          placeholder={profile.username.slice(0, 2).toUpperCase()}
          label={t("Elegir foto", "Choose photo")}
          editorEyebrow={t("Foto de perfil", "Profile photo")}
          editorTitle={t("Recorta tu foto", "Crop your photo")}
          className="profile-image-upload"
          aspect="square"
          onFileChange={setAvatar}
        />
      </div>
      <div className="profile-fields">
        <label className="field">
          <span>{t("Nombre visible", "Display name")}</span>
          <input
            name="username"
            defaultValue={profile.username}
            maxLength={30}
            required
          />
          {state.fieldErrors?.username ? (
            <small className="field-error">{state.fieldErrors.username[0]}</small>
          ) : null}
        </label>
        {state.message ? (
          <p className={state.ok ? "form-message success" : "form-message error"}>
            {state.message}
          </p>
        ) : null}
        <button className="primary-button" disabled={pending}>
          {pending ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />}
          {pending ? t("Guardando…", "Saving…") : t("Guardar perfil", "Save profile")}
        </button>
      </div>
    </form>
  );
}

/** Avatar, name and email, with an Edit button that opens the form in a sheet. */
export function ProfileCard({ profile, email }: { profile: Profile; email: string }) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);

  return (
    <section className="profile-summary">
      <Avatar name={profile.username} src={profile.avatar_url} size="lg" />
      <span>
        <strong>{profile.username}</strong>
        <small>{email}</small>
      </span>
      <button type="button" className="secondary-button compact-button" onClick={() => setEditing(true)}>
        <Pencil size={15} />
        {t("Editar", "Edit")}
      </button>
      <Sheet open={editing} onClose={() => setEditing(false)} title={t("Editar perfil", "Edit profile")}>
        <ProfileForm profile={profile} onSaved={() => setEditing(false)} />
      </Sheet>
    </section>
  );
}
