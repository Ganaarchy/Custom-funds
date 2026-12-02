/** Convert a NAV export (any format readNavCsv accepts) to canonical `date,nav` CSV, ascending, de-duplicated. */
import { readFileSync, writeFileSync } from "node:fs";
import { readNavCsv } from "../src/lib/csv";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("usage: tsx scripts/normalize-nav.ts <input.csv> <output.csv>");
const { rows, duplicates, conflicts } = readNavCsv(readFileSync(input, "utf8"));
if (conflicts.length) throw new Error(`Conflicting NAV values for ${conflicts.map((c) => c.date).join(", ")}`);
writeFileSync(output, ["date,nav", ...rows.map((r) => `${r.date},${r.nav.toFixed(2)}`)].join("\n") + "\n");
console.log(`${rows.length} rows written (${duplicates.length} duplicate dates dropped: ${duplicates.join(", ")})`);
