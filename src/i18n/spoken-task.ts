import type { Translator } from "@/i18n/get-dictionary";

export function spokenTask(
  t: Translator,
  task: { name: string; locationName?: string | null; instructions?: string | null },
) {
  const parts = [t("worker.task.speakLead", { name: task.name })];
  if (task.locationName) parts.push(t("worker.task.speakPlace", { place: task.locationName }));
  if (task.instructions?.trim()) parts.push(task.instructions.trim());
  return parts.join(" ");
}
