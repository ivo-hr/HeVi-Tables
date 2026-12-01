export type NavTable = { id: string; name: string; closed: boolean };
export type NavGroup = { id: string; name: string; mark: string; tables: NavTable[] };

type GroupRow = { id: string; name: string; mark: string; created_at: string };
type TableRow = { id: string; name: string; group_id: string | null; closed: boolean; created_at: string };

export const NAV_LIMIT = 7;

/**
 * Groups for the desktop "Grupos" menu: most recently active first (newest
 * table, or the group's creation if it has none), each with its newest tables.
 */
export function buildNavGroups(groups: GroupRow[], tables: TableRow[], limit = NAV_LIMIT): NavGroup[] {
  const byGroup = new Map<string, TableRow[]>();
  for (const table of tables) {
    if (!table.group_id) continue;
    const list = byGroup.get(table.group_id) ?? [];
    list.push(table);
    byGroup.set(table.group_id, list);
  }
  for (const list of byGroup.values()) {
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  const lastActivity = (group: GroupRow) => byGroup.get(group.id)?.[0]?.created_at ?? group.created_at;

  return [...groups]
    .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)))
    .slice(0, limit)
    .map((group) => ({
      id: group.id,
      name: group.name,
      mark: group.mark,
      tables: (byGroup.get(group.id) ?? [])
        .slice(0, limit)
        .map(({ id, name, closed }) => ({ id, name, closed }))
    }));
}
