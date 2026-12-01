import { describe, expect, it } from "vitest";

import { buildNavGroups } from "@/lib/nav-groups";

const group = (id: string, created_at: string) => ({ id, name: id, mark: id.toUpperCase(), created_at });
const table = (id: string, group_id: string, created_at: string) => ({ id, name: id, group_id, closed: false, created_at });

describe("buildNavGroups", () => {
  it("orders groups by their newest table, falling back to creation date", () => {
    const result = buildNavGroups(
      [group("old", "2026-01-01"), group("busy", "2026-02-01"), group("new", "2026-11-01")],
      [table("t1", "old", "2026-11-20"), table("t2", "busy", "2026-03-01")]
    );
    expect(result.map((item) => item.id)).toEqual(["old", "new", "busy"]);
  });

  it("caps groups and tables at the limit, newest tables first", () => {
    const groups = Array.from({ length: 9 }, (_, index) => group(`g${index}`, `2026-01-0${index + 1}`));
    const tables = Array.from({ length: 9 }, (_, index) => table(`t${index}`, "g0", `2026-12-0${index + 1}`));
    const result = buildNavGroups(groups, tables);
    expect(result).toHaveLength(7);
    expect(result[0].id).toBe("g0");
    expect(result[0].tables.map((item) => item.id)).toEqual(["t8", "t7", "t6", "t5", "t4", "t3", "t2"]);
  });
});
