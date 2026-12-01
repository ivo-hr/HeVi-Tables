import type { NumberSortOrder, PointSystem } from "@/lib/types";

export type ScorableRow = {
  id: string;
  position: number | null;
  pointsReceivable: number | null;
};

export type ScoredRow = ScorableRow & {
  pointsWon: number;
};

export class RuleValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleValidationError";
  }
}

export function sortByNumericValue<
  Row extends { id: string; numeric_value: number | null; created_at: string }
>(rows: readonly Row[], order: NumberSortOrder): Row[] {
  const direction = order === "asc" ? 1 : -1;
  return [...rows].sort((left, right) => {
    const difference =
      ((left.numeric_value ?? 0) - (right.numeric_value ?? 0)) * direction;
    return (
      difference ||
      left.created_at.localeCompare(right.created_at) ||
      left.id.localeCompare(right.id)
    );
  });
}

export function calculateProvisionalPoints(
  pointSystem: PointSystem,
  maxPoint: number,
  row: Pick<ScorableRow, "position" | "pointsReceivable">,
  automaticPosition?: number
) {
  if (pointSystem === "EC") {
    return Math.max(0, Math.min(row.pointsReceivable ?? 0, maxPoint));
  }

  const position = automaticPosition ?? row.position;
  if (pointSystem === "WtA") return position === 1 ? maxPoint : 0;
  return position ? Math.max(maxPoint - (position - 1) * 2, 0) : 0;
}

export function calculatePoints(
  pointSystem: PointSystem,
  maxPoint: number,
  rows: readonly ScorableRow[]
): ScoredRow[] {
  if (!Number.isFinite(maxPoint) || maxPoint <= 0) {
    throw new RuleValidationError("Los puntos máximos deben ser mayores que cero.");
  }

  if (rows.length === 0) {
    throw new RuleValidationError("La tabla necesita al menos un registro.");
  }

  if (pointSystem === "WtA") {
    const winners = rows.filter((row) => row.position === 1);
    if (winners.length !== 1) {
      throw new RuleValidationError("En «Winner takes all» tiene que haber exactamente un registro ganador.");
    }
  }

  if (pointSystem === "Pod") {
    const positions = rows.map((row) => row.position);
    if (positions.some((position) => !position || position < 1)) {
      throw new RuleValidationError("En «Podio» todos los registros necesitan una posición.");
    }
    if (new Set(positions).size !== positions.length) {
      throw new RuleValidationError("Las posiciones del podio no pueden repetirse.");
    }
  }

  return rows.map((row) => {
    let pointsWon = 0;

    if (pointSystem === "WtA") {
      pointsWon = row.position === 1 ? maxPoint : 0;
    } else if (pointSystem === "Pod") {
      pointsWon = Math.max(maxPoint - ((row.position ?? 1) - 1) * 2, 0);
    } else {
      const value = row.pointsReceivable;
      if (value === null || !Number.isFinite(value) || value < 0 || value > maxPoint) {
        throw new RuleValidationError(
          `Los puntos EC deben estar entre 0 y ${maxPoint}.`
        );
      }
      pointsWon = value;
    }

    return { ...row, pointsWon };
  });
}
