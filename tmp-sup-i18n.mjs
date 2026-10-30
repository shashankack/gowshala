import fs from "node:fs";
const s = fs.readFileSync(process.env.TEMP + "/gaushala-sup.js", "utf8");
const re = /"([a-zA-Z0-9_.]+)":N\(`((?:\\`|[^`])*)`,`((?:\\`|[^`])*)`,`((?:\\`|[^`])*)`\)/g;
const out = {};
let m;
while ((m = re.exec(s))) out[m[1]] = m[2];
fs.writeFileSync(process.env.TEMP + "/gaushala-sup-i18n.json", JSON.stringify(out, null, 2));
console.log("keys", Object.keys(out).length);
console.log(Object.keys(out).join("\n"));
