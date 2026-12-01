export const GROUP_TABS = ["tablas", "ranking", "info"] as const;
export type GroupTab = (typeof GROUP_TABS)[number];

export function groupTabFromHash(hash: string): GroupTab {
  const value = hash.replace(/^#/, "");
  // "miembros" is the old anchor for the members list, now under Info.
  if (value === "miembros") return "info";
  return (GROUP_TABS as readonly string[]).includes(value) ? (value as GroupTab) : "tablas";
}

/**
 * Switches the group tab without a navigation. history.replaceState does not
 * fire hashchange, so the event is dispatched by hand for GroupTabs and the
 * mobile nav to pick up.
 */
export function selectGroupTab(tab: GroupTab) {
  const url = new URL(window.location.href);
  url.hash = tab;
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  window.scrollTo({ top: 0 });
}
