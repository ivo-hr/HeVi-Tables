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
    "Añadido. Ya hay algo más que explicar.",
    "Dentro. El ranking se pone nervioso.",
    "Consta en acta. Negarlo ya no cuela.",
    "Apuntado. Todo muy objetivo, claro.",
    "Hecho. Otra fila para discutir."
  ],
  rowUpdated: [
    "Guardado. La versión anterior nunca existió.",
    "Corregido. Aquí no ha pasado nada.",
    "Actualizado. Ahora sí cuadra.",
    "Cambiado. Borra esa captura.",
    "Listo. Coartada mejorada."
  ],
  rowDeleted: [
    "Borrado. Nunca ocurrió.",
    "Fuera. El historial no hará comentarios.",
    "Eliminado. Una prueba menos.",
    "Retirado. Tú disimula.",
    "Hecho. Ya no consta."
  ],
  tableSettings: [
    "Guardado. La tabla mantiene la compostura.",
    "Cambios aplicados. Todo en orden.",
    "Actualizada. Nadie sabrá lo que costó.",
    "Guardado. Letra pequeña bajo control.",
    "Al día. La burocracia puede irse."
  ],
  tableClosed: [
    "Cerrada. Los puntos ya no aceptan sobornos.",
    "Caso cerrado. Hay sentencia.",
    "Se acabó. Reclamaciones, al archivo.",
    "Resultado final. Ahora a fingir deportividad.",
    "Cerrada. Que empiecen las excusas."
  ],
  profileUpdated: [
    "Perfil guardado. Sigues siendo tú.",
    "Guardado. Tú, pero mejor documentado.",
    "Perfil al día. Burocracia satisfecha.",
    "Listo. Ya eres presentable.",
    "Guardado. Expediente en orden."
  ],
  appearanceSaved: [
    "Guardado. Ahora parece a propósito.",
    "Tema aplicado. Buen gusto registrado.",
    "Colores guardados. Se acabó improvisar.",
    "Listo. La app va vestida como dijiste.",
    "Hecho. Cambio pequeño, mucha autoridad."
  ],
  inviteRenewed: [
    "Código nuevo. El viejo ya no abre nada.",
    "Renovado. El anterior, jubilado.",
    "Hecho. Frontera bajo control.",
    "Listo. Los rezagados necesitarán el nuevo.",
    "Código cambiado. Seguridad razonable."
  ],
  groupIdentity: [
    "Siglas guardadas. El grupo ya tiene placa.",
    "Hecho. Tres símbolos bastan.",
    "Guardado. Ahora el grupo firma así.",
    "Siglas listas. Cortas y vuestras.",
    "Guardado. Matrícula nueva."
  ],
  pushEnabled: [
    "Avisos activados. La tabla ya sabe dónde estás.",
    "Activados. Adiós al silencio.",
    "Avisos encendidos. Luego no digas que no.",
    "Este dispositivo ya está avisado.",
    "Listo. Las novedades te encontrarán."
  ],
  pushDisabled: [
    "Avisos desactivados. Un poco de paz.",
    "Fuera avisos. Silencio.",
    "Apagados. Lo que pase, pasará sin avisar.",
    "Hecho. Este dispositivo se desentiende.",
    "Silencio. La tabla puede esperar."
  ]
} as const;

export const EMPTY_NOTIFICATION_COPY = [
  { title: "Nada nuevo", body: "Por una vez, nadie ha tocado nada." },
  { title: "Silencio administrativo", body: "Sospechoso." },
  { title: "Sin novedades", body: "El caos se ha cogido la tarde libre." },
  { title: "Aquí no pasa nada", body: "Disfrútalo mientras dure." },
  { title: "Bandeja limpia", body: "Nadie ha dejado pruebas." }
] as const;

export const TEST_NOTIFICATION_COPY = [
  { title: "Avisos en servicio", body: "Funciona. La próxima vendrá con consecuencias." },
  { title: "Te hemos encontrado", body: "Este dispositivo ya está en el ajo." },
  { title: "Prueba recibida", body: "La tecnología cumple. No te acostumbres." },
  { title: "Solo era un ensayo", body: "El siguiente puede traer puntos." },
  { title: "Notificación operativa", body: "Ha sonado cuando tocaba. Todo un lujo. 🔔" }
] as const;

export const SUCCESS_COPY_EN: {
  [K in keyof typeof SUCCESS_COPY]: readonly [string, string, string, string, string];
} = {
  rowAdded: [
    "Added. One more thing to explain.",
    "In. The leaderboard is sweating.",
    "On the record. Too late to deny it.",
    "Logged. Totally objective, obviously.",
    "Done. Another row to argue about."
  ],
  rowUpdated: [
    "Saved. The old version never existed.",
    "Fixed. Nothing to see here.",
    "Updated. Now it adds up.",
    "Changed. Delete that screenshot.",
    "Done. Better alibi."
  ],
  rowDeleted: [
    "Deleted. Never happened.",
    "Gone. History declines to comment.",
    "Deleted. One less piece of evidence.",
    "Removed. Act natural.",
    "Done. Off the record."
  ],
  tableSettings: [
    "Saved. The table keeps its composure.",
    "Changes applied. All in order.",
    "Updated. Nobody needs to know how long that took.",
    "Saved. Small print handled.",
    "Up to date. Bureaucracy dismissed."
  ],
  tableClosed: [
    "Closed. Points no longer accept bribes.",
    "Case closed. The verdict is in.",
    "It's over. Appeals go in the bin.",
    "Final result. Now pretend to be a good sport.",
    "Closed. Let the excuses begin."
  ],
  profileUpdated: [
    "Profile saved. Still you.",
    "Saved. You, but better documented.",
    "Profile updated. Paperwork satisfied.",
    "Done. You're presentable now.",
    "Saved. File in order."
  ],
  appearanceSaved: [
    "Saved. Looks intentional now.",
    "Theme applied. Taste on record.",
    "Colours saved. No more improvising.",
    "Done. The app's wearing what you picked.",
    "Done. Small change, big authority."
  ],
  inviteRenewed: [
    "New code. The old one opens nothing.",
    "Rotated. The old one's retired.",
    "Done. Border secured.",
    "Done. Latecomers need the new one.",
    "Code changed. Reasonably secure again."
  ],
  groupIdentity: [
    "Mark saved. The group has a badge now.",
    "Done. Three symbols is plenty.",
    "Saved. That's the group's signature now.",
    "Mark ready. Short and yours.",
    "Saved. New number plates."
  ],
  pushEnabled: [
    "Notifications on. The table knows where you live.",
    "On. So much for peace and quiet.",
    "Alerts on. Don't say we didn't warn you.",
    "This device has been warned.",
    "Done. News will find you."
  ],
  pushDisabled: [
    "Notifications off. Some peace at last.",
    "Off. Silence.",
    "Alerts off. Whatever happens, happens quietly.",
    "Done. This device is out of the loop.",
    "Silence. The table can wait."
  ]
};

export const EMPTY_NOTIFICATION_COPY_EN = [
  { title: "Nothing new", body: "For once, nobody touched anything." },
  { title: "Radio silence", body: "Suspicious." },
  { title: "No updates", body: "Chaos took the afternoon off." },
  { title: "Nothing happening", body: "Enjoy it while it lasts." },
  { title: "All clear", body: "Nobody left any evidence." }
] as const;

export const TEST_NOTIFICATION_COPY_EN = [
  { title: "Notifications online", body: "It works. Next one comes with consequences." },
  { title: "Found you", body: "This device is in the loop now." },
  { title: "Test received", body: "Technology delivered. Don't get used to it." },
  { title: "Just a drill", body: "The next one might involve points." },
  { title: "Notifications operational", body: "Rang right on cue. What a luxury. 🔔" }
] as const;
