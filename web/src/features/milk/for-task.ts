import { apiGet, apiPost } from "@/lib/api/client";
import { suggestMilkShift, type MilkShift } from "@/lib/constants/milk";
import { farmDateKey, toFarmParts } from "@/lib/formatting/farm-time";
import type { WorkerTask } from "@/types/domain";

export type TaskMilkCow = {
  id: string;
  name: string;
  internalCode: string;
  currentTagNumber: string | null;
  lactationStatus?: string | null;
  entry: { litres: number } | null;
};

export type TaskMilkBoard = {
  sessionId: string;
  shift: Exclude<MilkShift, "CUSTOM">;
  sessionOpen: boolean;
  recorded: number;
  board: TaskMilkCow[];
};

export function isMilkingTask(task: Pick<WorkerTask, "name" | "categoryName">) {
  return /milk/i.test(`${task.categoryName} ${task.name}`);
}

type SessionPayload = {
  board: {
    session: { id: string; status: string };
    board: TaskMilkCow[];
    recorded: number;
  };
};

/** Open today's matching milk session and return the cow board for a milking task. */
export async function milkBoardForTask(
  task: Pick<WorkerTask, "name" | "categoryName" | "dueStartAt">,
): Promise<TaskMilkBoard | null> {
  if (!isMilkingTask(task)) return null;

  const due = new Date(task.dueStartAt);
  const when = Number.isNaN(due.getTime()) ? new Date() : due;
  const farmDate = farmDateKey(when);
  const shift = suggestMilkShift(toFarmParts(when).hour);

  let sessionId: string | null = null;
  try {
    const opened = await apiPost<{ session?: { id: string } | null }>("/api/v1/milk", {
      action: "open",
      shift,
      farmDate,
    });
    sessionId = opened.session?.id ?? null;
  } catch {
    sessionId = null;
  }

  if (!sessionId) {
    try {
      const day = await apiGet<{ sessions: { id: string; shift: string }[] }>("/api/v1/milk", {
        view: "day",
        date: farmDate,
      });
      sessionId = day.sessions.find((session) => session.shift === shift)?.id ?? null;
    } catch {
      return null;
    }
  }
  if (!sessionId) return null;

  try {
    const res = await apiGet<SessionPayload>("/api/v1/milk", { view: "session", id: sessionId });
    return {
      sessionId: res.board.session.id,
      shift,
      sessionOpen: res.board.session.status === "OPEN",
      recorded: res.board.recorded,
      board: res.board.board,
    };
  } catch {
    return null;
  }
}
