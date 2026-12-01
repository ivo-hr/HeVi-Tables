import { describe, expect, it } from "vitest";

import { closingState, sortOpenTables } from "@/lib/open-tables";

describe("closingState", () => {
  it("labels dates relative to today", () => {
    expect(closingState(null, "2026-12-01")).toEqual({ kind: "none" });
    expect(closingState("2026-12-01", "2026-12-01")).toEqual({ kind: "today" });
    expect(closingState("2026-12-02", "2026-12-01")).toEqual({ kind: "tomorrow" });
    expect(closingState("2026-12-12", "2026-12-01")).toEqual({ kind: "future", days: 11 });
    expect(closingState("2026-11-28", "2026-12-01")).toEqual({ kind: "past", days: 3 });
  });

  it("crosses month and year boundaries", () => {
    expect(closingState("2027-01-01", "2026-12-31")).toEqual({ kind: "tomorrow" });
  });
});

describe("sortOpenTables", () => {
  it("puts dated tables first by date, then undated newest first", () => {
    const sorted = sortOpenTables([
      { id: "a", scheduled_close_date: null, created_at: "2026-11-01T00:00:00Z" },
      { id: "b", scheduled_close_date: "2026-12-20", created_at: "2026-10-01T00:00:00Z" },
      { id: "c", scheduled_close_date: null, created_at: "2026-11-20T00:00:00Z" },
      { id: "d", scheduled_close_date: "2026-11-30", created_at: "2026-10-01T00:00:00Z" }
    ]);
    expect(sorted.map((table) => table.id)).toEqual(["d", "b", "c", "a"]);
  });
});
