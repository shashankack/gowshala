const DONE = new Set(["COMPLETED", "VERIFIED", "SUBMITTED"]);

export function isTaskDone(status: string) {
  return DONE.has(status);
}

export function farmTimeLabel(value: string) {
  if (/^\d{2}:\d{2}$/.test(value)) {
    const [hour, minute] = value.split(":").map(Number);
    const date = new Date(Date.UTC(2020, 0, 1, hour, minute));
    return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  }
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export function farmDayLabel(dateKey: string) {
  return new Date(`${dateKey}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });
}

/** A saved task note may start with a measured amount, then the spoken text. */
export function splitTaskNote(note: string | null) {
  if (!note) return { quantity: "", amount: "", text: "" };
  const [first, ...rest] = note.split("\n");
  const match = first.trim().match(/^(\d+(?:\.\d+)?)(?:\s+(\S+))?$/);
  if (!match) return { quantity: "", amount: "", text: note };
  return {
    quantity: match[1] ?? "",
    amount: match[2] ? `${match[1]} ${match[2]}` : match[1] ?? "",
    text: rest.join("\n").trim(),
  };
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

export function categoryTone(name: string) {
  const value = name.toLowerCase();
  if (value.includes("milk")) return "bg-accent/20 text-accent-foreground dark:text-accent";
  if (value.includes("feed") || value.includes("fodder") || value.includes("grass")) return "bg-secondary text-primary";
  if (value.includes("water")) return "bg-muted text-muted-foreground";
  if (value.includes("clean") || value.includes("gobar") || value.includes("shed")) return "bg-secondary text-foreground/80";
  if (value.includes("health") || value.includes("vet") || value.includes("care")) return "bg-destructive/10 text-destructive";
  return "bg-secondary text-primary";
}

export function categoryImage(name: string) {
  const value = name.toLowerCase();
  if (value.includes("milk")) return "/images/milk.jpg";
  if (value.includes("feed") || value.includes("fodder") || value.includes("grass")) return "/images/feeding.jpg";
  if (value.includes("water")) return "/images/water.jpg";
  if (value.includes("clean") || value.includes("gobar") || value.includes("dung")) return "/images/problems/cleaning.webp";
  if (value.includes("health") || value.includes("vet") || value.includes("care") || value.includes("calf")) {
    return "/images/calf.jpg";
  }
  return "/images/problems/overview.webp";
}

export function problemImage(type: string) {
  const key = type.toLowerCase();
  if (key === "water") return "/images/problems/water.webp";
  if (key === "fodder") return "/images/problems/fodder.webp";
  if (key === "health" || key === "animal") return "/images/problems/animal.webp";
  if (key === "clean" || key === "cleaning") return "/images/problems/cleaning.webp";
  if (key === "equipment") return "/images/problems/equipment.webp";
  if (key === "electricity") return "/images/problems/electricity.webp";
  if (key === "material") return "/images/problems/materials.webp";
  if (key === "weather") return "/images/problems/weather.webp";
  return "/images/problems/other.webp";
}

export function instructionSteps(instructions: string | null) {
  if (!instructions?.trim()) return [];
  const lines = instructions
    .split(/\n+/)
    .map((line) => line.replace(/^\d+[\).\s]+/, "").trim())
    .filter(Boolean);
  if (lines.length > 1) return lines;
  return instructions
    .split(/(?<=\.)\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
}
