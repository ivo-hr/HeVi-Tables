"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode
} from "react";
import {
  Activity,
  CalendarRange,
  Flame,
  LoaderCircle,
  Search,
  Trophy
} from "lucide-react";

import { Leaderboard } from "@/components/leaderboard";
import { useLanguage } from "@/components/language-provider";
import { SelectField } from "@/components/select-field";
import {
  calendarPeriodLabel,
  calendarPeriodOptions,
  currentCalendarPeriodKey
} from "@/lib/calendar-periods";
import { groupTabFromHash } from "@/lib/group-tabs";
import { userRankingPosition } from "@/lib/ranking";
import {
  loadBrowserClient,
  whenIdle,
  type BrowserClient
} from "@/lib/supabase/lazy-client";
import type { LeaderboardEntry } from "@/lib/types";

export type RankingPeriod = "week" | "month" | "all";

const PERIODS: Array<{ value: RankingPeriod; label: string }> = [
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
  { value: "all", label: "Histórico" }
];

type RankingContextValue = {
  entries: LeaderboardEntry[];
  period: RankingPeriod;
  tableId: string;
  anchorDate: string;
  refreshing: boolean;
  error: string | null;
  updatedAt: Date | null;
  selectPeriod: (period: RankingPeriod) => void;
  selectTable: (tableId: string) => void;
  selectAnchorDate: (date: string) => void;
};

const RankingContext = createContext<RankingContextValue | null>(null);

// Realtime accepts at most 100 values in an `in` filter.
const MAX_FILTER_IDS = 100;
// Off the leaderboard tab only the header chip shows the ranking, so bursts
// of changes are folded into one recalculation.
const FAST_REFRESH_MS = 140;
const BACKGROUND_REFRESH_MS = 3000;
let channelSequence = 0;

function rowTableId(payload: { new: unknown; old: unknown }) {
  const record = (payload.new ?? payload.old) as { table_id?: unknown } | null;
  return typeof record?.table_id === "string" ? record.table_id : null;
}

function useRanking() {
  const value = useContext(RankingContext);
  if (!value) throw new Error("Ranking components require RankingProvider.");
  return value;
}

export function RankingProvider({
  groupId,
  tableIds,
  initialEntries,
  initialPeriod,
  initialTableId,
  initialAnchorDate,
  initialError = null,
  children
}: {
  groupId: string;
  /** The group's tables, so the live feed only carries this group's entries. */
  tableIds: string[];
  initialEntries: LeaderboardEntry[];
  initialPeriod: RankingPeriod;
  initialTableId: string | null;
  initialAnchorDate: string | null;
  initialError?: string | null;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const [entries, setEntries] = useState(initialEntries);
  const [period, setPeriod] = useState(initialPeriod);
  const [tableId, setTableId] = useState(initialTableId ?? "");
  const [anchorDate, setAnchorDate] = useState(
    initialPeriod === "all"
      ? ""
      : initialAnchorDate ?? currentCalendarPeriodKey(initialPeriod)
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [, startTransition] = useTransition();
  const periodRef = useRef(period);
  const tableRef = useRef(tableId);
  const anchorRef = useRef(anchorDate);
  const requestRef = useRef(0);

  const loadRanking = useCallback(
    async (
      nextPeriod = periodRef.current,
      nextTableId = tableRef.current,
      nextAnchorDate = anchorRef.current
    ) => {
      const request = ++requestRef.current;
      setRefreshing(true);
      const supabase = await loadBrowserClient();
      const result = await supabase.rpc("get_group_leaderboard", {
        p_group_id: groupId,
        p_period: nextPeriod,
        p_table_id: nextTableId || null,
        p_anchor_date: nextPeriod === "all" ? null : nextAnchorDate || null
      });
      if (request !== requestRef.current) return;

      if (result.error) {
        setError(t("No se pudo actualizar el ranking.", "Couldn't update the leaderboard."));
      } else {
        startTransition(() => {
          setEntries((result.data ?? []) as LeaderboardEntry[]);
          setError(null);
          setUpdatedAt(new Date());
        });
      }
      setRefreshing(false);
    },
    [groupId, t]
  );

  const updateUrl = useCallback((
    nextPeriod: RankingPeriod,
    nextTableId: string,
    nextAnchorDate: string
  ) => {
    const url = new URL(window.location.href);
    url.searchParams.set("period", nextPeriod);
    if (nextTableId) url.searchParams.set("table", nextTableId);
    else url.searchParams.delete("table");
    if (nextPeriod !== "all" && nextAnchorDate) {
      url.searchParams.set("date", nextAnchorDate);
    } else {
      url.searchParams.delete("date");
    }
    url.hash = "ranking";
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, []);

  const chooseFilters = useCallback(
    (nextPeriod: RankingPeriod, nextTableId: string, nextAnchorDate: string) => {
      periodRef.current = nextPeriod;
      tableRef.current = nextTableId;
      anchorRef.current = nextAnchorDate;
      setPeriod(nextPeriod);
      setTableId(nextTableId);
      setAnchorDate(nextAnchorDate);
      updateUrl(nextPeriod, nextTableId, nextAnchorDate);
      void loadRanking(nextPeriod, nextTableId, nextAnchorDate);
    },
    [loadRanking, updateUrl]
  );

  // Tables created or deleted while the page is open, so their entries are
  // followed without a reload.
  const tableIdsKey = tableIds.join(",");
  const [liveTableIds, setLiveTableIds] = useState(tableIds);
  useEffect(() => {
    setLiveTableIds(tableIdsKey ? tableIdsKey.split(",") : []);
  }, [tableIdsKey]);
  const liveTableIdsKey = [...liveTableIds].sort().join(",");

  // A change marks the ranking stale. It is recalculated straight away on the
  // leaderboard tab, a little later on the other tabs (only the header chip
  // shows it), and not at all while the browser tab is hidden: it catches up
  // when the page is visible again.
  const scheduleRefreshRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    let refreshTimer: number | undefined;
    let timerDelay = 0;
    let stale = false;
    const onLeaderboardTab = () =>
      groupTabFromHash(window.location.hash) === "ranking";

    const flush = () => {
      if (!stale || document.visibilityState !== "visible") return;
      const delay = onLeaderboardTab() ? FAST_REFRESH_MS : BACKGROUND_REFRESH_MS;
      // Don't push back a refresh that is already due sooner.
      if (refreshTimer !== undefined && timerDelay <= delay) return;
      window.clearTimeout(refreshTimer);
      timerDelay = delay;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        stale = false;
        void loadRanking();
      }, delay);
    };

    scheduleRefreshRef.current = () => {
      stale = true;
      flush();
    };

    document.addEventListener("visibilitychange", flush);
    window.addEventListener("hashchange", flush);
    return () => {
      window.clearTimeout(refreshTimer);
      scheduleRefreshRef.current = () => undefined;
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("hashchange", flush);
    };
  }, [loadRanking]);

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    // The live feed starts once the page is idle; see lazy-client.ts.
    const cancelIdle = whenIdle(() => {
      void loadBrowserClient().then((supabase) => {
        if (cancelled) return;
        const channel = subscribeToRanking(supabase);
        stop = () => void supabase.removeChannel(channel);
      });
    });
    return () => {
      cancelled = true;
      cancelIdle();
      stop?.();
    };
  }, [groupId, liveTableIdsKey]);

  function subscribeToRanking(supabase: BrowserClient) {
    const ids = liveTableIdsKey ? liveTableIdsKey.split(",") : [];
    const idSet = new Set(ids);
    const scheduleRefresh = () => scheduleRefreshRef.current();
    const channel = supabase.channel(
      `live-ranking:${groupId}:${++channelSequence}`
    );

    if (ids.length) {
      // Inserts and updates are filtered on the server to this group's
      // tables. Past the filter's limit, everything arrives and is checked here.
      const rowFilter =
        ids.length <= MAX_FILTER_IDS ? `table_id=in.(${ids.join(",")})` : undefined;
      const onRowChange = (payload: { new: unknown; old: unknown }) => {
        const tableId = rowTableId(payload);
        if (!tableId || idSet.has(tableId)) scheduleRefresh();
      };
      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "tabla_filas", filter: rowFilter },
          onRowChange
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "tabla_filas", filter: rowFilter },
          onRowChange
        )
        // Delete events can't be filtered and, under RLS, only carry the row
        // id, so any visible delete triggers a refresh. Deletes are rare.
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "tabla_filas" },
          scheduleRefresh
        );
    }

    channel
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tablas",
          filter: `group_id=eq.${groupId}`
        },
        (payload) => {
          const added = (payload.new as { id?: unknown } | null)?.id;
          const removed = (payload.old as { id?: unknown } | null)?.id;
          if (payload.eventType === "INSERT" && typeof added === "string") {
            setLiveTableIds((current) =>
              current.includes(added) ? current : [...current, added]
            );
          } else if (payload.eventType === "DELETE" && typeof removed === "string") {
            setLiveTableIds((current) => current.filter((id) => id !== removed));
          }
          scheduleRefresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "grupo_miembros",
          filter: `group_id=eq.${groupId}`
        },
        scheduleRefresh
      )
      .subscribe();

    return channel;
  }

  const value = useMemo<RankingContextValue>(
    () => ({
      entries,
      period,
      tableId,
      anchorDate,
      refreshing,
      error,
      updatedAt,
      selectPeriod: (nextPeriod) =>
        chooseFilters(
          nextPeriod,
          tableRef.current,
          nextPeriod === "all" ? "" : currentCalendarPeriodKey(nextPeriod)
        ),
      selectTable: (nextTableId) =>
        chooseFilters(periodRef.current, nextTableId, anchorRef.current),
      selectAnchorDate: (nextAnchorDate) =>
        chooseFilters(periodRef.current, tableRef.current, nextAnchorDate)
    }),
    [anchorDate, chooseFilters, entries, error, period, refreshing, tableId, updatedAt]
  );

  return <RankingContext.Provider value={value}>{children}</RankingContext.Provider>;
}

export function PersonalRankingScore({ userId }: { userId: string }) {
  const { locale, t } = useLanguage();
  const { entries, period, anchorDate, refreshing } = useRanking();
  const entry = entries.find((candidate) => candidate.user_id === userId);
  const position = userRankingPosition(entries, userId);
  const periodLabel =
    period === "all"
      ? t("Histórico", "All time")
      : calendarPeriodLabel(period, anchorDate, new Date(), locale);

  return (
    <aside className="personal-score group-personal-score" aria-live="polite">
      <span className="score-icon">
        <Flame size={23} />
      </span>
      <small>{t("Tu posición", "Your position")} · {periodLabel}</small>
      <strong>{position ? `#${position}` : "—"}</strong>
      <p>
        <b>{entry?.points ?? 0}</b> {t("puntos en", "points from")} {entry?.entries_count ?? 0} {t("registros", "entries")}
      </p>
      {refreshing ? <span className="score-refreshing"><LoaderCircle className="spin" size={13} /> {t("Actualizando", "Updating")}</span> : null}
    </aside>
  );
}

/** Compact "#2 · 42 pts" pill for the group header. */
export function PersonalRankingChip({ userId }: { userId: string }) {
  const { t } = useLanguage();
  const { entries, refreshing } = useRanking();
  const entry = entries.find((candidate) => candidate.user_id === userId);
  const position = userRankingPosition(entries, userId);

  return (
    <span className="score-chip" aria-live="polite" title={t("Tu posición este periodo", "Your position this period")}>
      {refreshing ? <LoaderCircle className="spin" size={14} /> : <Flame size={15} />}
      <b>{position ? `#${position}` : "—"}</b>
      <span>{entry?.points ?? 0} pts</span>
    </span>
  );
}

export function LiveRanking({
  tables
}: {
  tables: Array<{
    id: string;
    name: string;
    createdAt: string;
    closedAt: string | null;
  }>;
}) {
  const { locale, t } = useLanguage();
  const {
    entries,
    period,
    tableId,
    anchorDate,
    refreshing,
    error,
    updatedAt,
    selectPeriod,
    selectTable,
    selectAnchorDate
  } = useRanking();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const selectedTable = tables.find((table) => table.id === tableId);
  const calendarOptions = useMemo(
    () =>
      period === "all"
        ? []
        : calendarPeriodOptions(
            period,
            tables.map((table) => table.closedAt ?? table.createdAt),
            new Date(),
            locale
          ),
    [locale, period, tables]
  );
  const selectedPeriodLabel =
    period === "all" ? t("Histórico", "All time") : calendarPeriodLabel(period, anchorDate, new Date(), locale);
  const hasHiddenFilters = Boolean(
    tableId ||
      (period !== "all" && anchorDate !== currentCalendarPeriodKey(period))
  );

  return (
    <section
      className="ranking-section group-ranking-section live-ranking-section"
      id="ranking"
      aria-busy={refreshing}
    >
      <div className="section-title-row">
        <div>
          <span className="eyebrow">
            <Trophy size={14} /> {t("Clasificación del grupo", "Group standings")}
          </span>
          <h2>{selectedTable?.name ?? t("Ranking general", "Overall leaderboard")}</h2>
        </div>
        <button
          type="button"
          className={hasHiddenFilters ? "filter-reveal-button active" : "filter-reveal-button"}
          aria-label={filtersOpen ? t("Ocultar filtros del ranking", "Hide leaderboard filters") : t("Buscar y filtrar el ranking", "Search and filter the leaderboard")}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((current) => !current)}
        >
          <Search size={18} />
          {hasHiddenFilters ? <span aria-hidden="true" /> : null}
        </button>
      </div>
      <div className="period-tabs ranking-period-tabs" role="tablist" aria-label={t("Periodo del ranking", "Leaderboard period")}>
        {PERIODS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            className={period === item.value ? "active" : undefined}
            aria-selected={period === item.value}
            onClick={() => selectPeriod(item.value)}
          >
            {item.value === "week" ? t("Semana", "Week") : item.value === "month" ? t("Mes", "Month") : t("Histórico", "All time")}
          </button>
        ))}
      </div>
      {filtersOpen ? (
        <div className="ranking-filter-panel">
          {period !== "all" ? (
            <SelectField
              name="ranking_calendar_period"
              ariaLabel={period === "week" ? t("Semana del ranking", "Leaderboard week") : t("Mes del ranking", "Leaderboard month")}
              value={anchorDate}
              onValueChange={selectAnchorDate}
              options={calendarOptions}
            />
          ) : null}
          <SelectField
            id="table-filter"
            name="table"
            ariaLabel={t("Filtrar por tabla", "Filter by table")}
            value={tableId}
            onValueChange={selectTable}
            options={[
              { value: "", label: t("Todas las tablas", "All tables") },
              ...tables.map((table) => ({ value: table.id, label: table.name }))
            ]}
          />
        </div>
      ) : null}
      <div className="ranking-toolbar">
        <span className="ranking-period-summary">
          <CalendarRange size={14} /> {selectedPeriodLabel}
          {selectedTable ? ` · ${selectedTable.name}` : ""}
        </span>
        <span className={refreshing ? "ranking-live-status refreshing" : "ranking-live-status"}>
          {refreshing ? <LoaderCircle className="spin" size={14} /> : <Activity size={14} />}
          {refreshing
            ? t("Recalculando…", "Recalculating…")
            : updatedAt
              ? t("Actualizado al momento", "Up to date")
              : t("En directo", "Live")}
        </span>
      </div>
      {error ? <p className="form-message error">{error}</p> : <Leaderboard entries={entries} />}
    </section>
  );
}
