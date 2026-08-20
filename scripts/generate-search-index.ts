import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { allChapters, getArchitecturePatterns, getGlossaryTerms } from "@/lib/content-registry";
import { buildSearchIndex } from "@/lib/search/build-index";

const index = buildSearchIndex(allChapters, getGlossaryTerms(), getArchitecturePatterns());

const outDir = path.join(process.cwd(), "public");
mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "search-index.json");
writeFileSync(outFile, JSON.stringify(index));

console.log(`Search index generated: ${index.length} entries -> ${outFile}`);
