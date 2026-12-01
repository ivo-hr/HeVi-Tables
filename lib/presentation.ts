export const ITEM_TONES = ["sage", "blue", "rose", "amber", "plum"] as const;

export type ItemTone = (typeof ITEM_TONES)[number];

export function stableIndex(seed: string, length: number) {
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError("The list must contain at least one item.");
  }

  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0) % length;
}

export function stableVariant<const T>(seed: string, variants: readonly T[]): T {
  return variants[stableIndex(seed, variants.length)];
}

export function stableToneClass(seed: string) {
  return `item-tone-${stableVariant(seed, ITEM_TONES)}`;
}

export const SUCCESS_COPY = {
  rowAdded: [
    "Registro añadido.",
    "Apuntado.",
    "Añadido a la tabla.",
    "Registro guardado.",
    "Hecho, ya está en la tabla."
  ],
  rowUpdated: [
    "Cambios guardados.",
    "Registro actualizado.",
    "Guardado.",
    "Registro corregido.",
    "Hecho."
  ],
  rowDeleted: [
    "Registro eliminado.",
    "Borrado.",
    "Eliminado de la tabla.",
    "Registro borrado.",
    "Hecho, ya no está."
  ],
  tableSettings: [
    "Ajustes guardados.",
    "Tabla actualizada.",
    "Guardado.",
    "Cambios guardados.",
    "Hecho."
  ],
  tableClosed: [
    "Tabla cerrada. Puntos repartidos.",
    "Cerrada. Ya no se puede editar.",
    "Tabla cerrada.",
    "Cerrada. Que nadie se queje.",
    "Tabla cerrada. Resultado final."
  ],
  profileUpdated: [
    "Perfil guardado.",
    "Perfil actualizado.",
    "Guardado.",
    "Cambios guardados.",
    "Hecho."
  ],
  appearanceSaved: [
    "Apariencia guardada.",
    "Guardado.",
    "Tema guardado.",
    "Colores guardados.",
    "Hecho."
  ],
  inviteRenewed: [
    "Código nuevo. El anterior ya no sirve.",
    "Código renovado.",
    "Hecho. El código viejo ya no funciona.",
    "Código cambiado.",
    "Nuevo código listo."
  ],
  groupIdentity: [
    "Siglas guardadas.",
    "Siglas cambiadas.",
    "Guardado.",
    "Hecho.",
    "Siglas actualizadas."
  ],
  pushEnabled: [
    "Avisos activados.",
    "Activados en este dispositivo.",
    "Hecho. Te avisaremos aquí.",
    "Avisos encendidos.",
    "Listo."
  ],
  pushDisabled: [
    "Avisos desactivados.",
    "Desactivados en este dispositivo.",
    "Hecho. Aquí ya no te avisaremos.",
    "Avisos apagados.",
    "Listo."
  ]
} as const;

export const EMPTY_NOTIFICATION_COPY = [
  { title: "Nada nuevo", body: "Cuando pase algo en tus grupos, aparecerá aquí." },
  { title: "Sin avisos", body: "Cuando pase algo en tus grupos, aparecerá aquí." },
  { title: "Todo tranquilo", body: "Cuando pase algo en tus grupos, aparecerá aquí." },
  { title: "Nada nuevo", body: "Cuando pase algo en tus grupos, aparecerá aquí." },
  { title: "Sin avisos", body: "Cuando pase algo en tus grupos, aparecerá aquí." }
] as const;

export const TEST_NOTIFICATION_COPY = [
  { title: "Avisos activados", body: "Así te llegarán las novedades." },
  { title: "Prueba de aviso", body: "Si ves esto, funciona." },
  { title: "Avisos activados", body: "Si ves esto, funciona." },
  { title: "Prueba de aviso", body: "Así te llegarán las novedades." },
  { title: "Avisos activados", body: "Todo listo en este dispositivo." }
] as const;

export const SUCCESS_COPY_EN: {
  [K in keyof typeof SUCCESS_COPY]: readonly [string, string, string, string, string];
} = {
  rowAdded: [
    "Entry added.",
    "Logged.",
    "Added to the table.",
    "Entry saved.",
    "Done, it's on the table."
  ],
  rowUpdated: [
    "Changes saved.",
    "Entry updated.",
    "Saved.",
    "Entry fixed.",
    "Done."
  ],
  rowDeleted: [
    "Entry deleted.",
    "Deleted.",
    "Removed from the table.",
    "Entry removed.",
    "Done, it's gone."
  ],
  tableSettings: [
    "Settings saved.",
    "Table updated.",
    "Saved.",
    "Changes saved.",
    "Done."
  ],
  tableClosed: [
    "Table closed. Points handed out.",
    "Closed. No more edits.",
    "Table closed.",
    "Closed. No complaints.",
    "Table closed. Final result."
  ],
  profileUpdated: [
    "Profile saved.",
    "Profile updated.",
    "Saved.",
    "Changes saved.",
    "Done."
  ],
  appearanceSaved: [
    "Appearance saved.",
    "Saved.",
    "Theme saved.",
    "Colours saved.",
    "Done."
  ],
  inviteRenewed: [
    "New code. The old one no longer works.",
    "Code renewed.",
    "Done. The old code no longer works.",
    "Code changed.",
    "New code ready."
  ],
  groupIdentity: [
    "Mark saved.",
    "Mark changed.",
    "Saved.",
    "Done.",
    "Mark updated."
  ],
  pushEnabled: [
    "Notifications on.",
    "Turned on for this device.",
    "Done. We'll notify you here.",
    "Notifications enabled.",
    "All set."
  ],
  pushDisabled: [
    "Notifications off.",
    "Turned off for this device.",
    "Done. No more notifications here.",
    "Notifications disabled.",
    "All set."
  ]
};

export const EMPTY_NOTIFICATION_COPY_EN = [
  { title: "Nothing new", body: "When something happens in your groups, it'll show up here." },
  { title: "No notifications", body: "When something happens in your groups, it'll show up here." },
  { title: "All quiet", body: "When something happens in your groups, it'll show up here." },
  { title: "Nothing new", body: "When something happens in your groups, it'll show up here." },
  { title: "No notifications", body: "When something happens in your groups, it'll show up here." }
] as const;

export const TEST_NOTIFICATION_COPY_EN = [
  { title: "Notifications on", body: "This is how updates will reach you." },
  { title: "Test notification", body: "If you can see this, it works." },
  { title: "Notifications on", body: "If you can see this, it works." },
  { title: "Test notification", body: "This is how updates will reach you." },
  { title: "Notifications on", body: "All set on this device." }
] as const;
