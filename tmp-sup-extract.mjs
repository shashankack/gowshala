import fs from "node:fs";
const s = fs.readFileSync(process.env.TEMP + "/gaushala-sup.js", "utf8");
const needles = [
  "Good morning",
  "Needs attention",
  "Milk sales",
  "Assign a task",
  "Today's numbers",
  "Fodder",
  "udhaar",
  "On track",
  "Workers assigned",
  "Photos today",
  "View livestock",
  "Manage fodder",
  "View stock",
];
for (const n of needles) {
  const i = s.indexOf(n);
  console.log("----", n, "@", i, "----");
  if (i >= 0) console.log(s.slice(Math.max(0, i - 60), i + 220));
  console.log("");
}
