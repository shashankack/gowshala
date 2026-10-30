import fs from "node:fs";

const s = fs.readFileSync(process.env.TEMP + "/gaushala-index.js", "utf8");
console.log("len", s.length);

const routes = new Set();
const re = /["'](\/[a-zA-Z0-9_\-/:.[\]?]{1,90})["']/g;
let m;
while ((m = re.exec(s))) routes.add(m[1]);
console.log("--- routes ---");
for (const r of [...routes].sort()) console.log(r);

const keys = new Set();
const kre = /["']((?:nav|home|login|today|task|milk|cow|expense|request|proof|guest|admin|worker|demo)[A-Za-z0-9_.]{0,40})["']/g;
while ((m = kre.exec(s))) keys.add(m[1]);
console.log("--- keys sample ---");
for (const r of [...keys].sort().slice(0, 400)) console.log(r);
