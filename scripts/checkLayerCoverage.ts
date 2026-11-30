/**
 * coverage/lcov.info を src/<層>/ ごとに集計し、行と関数のカバレッジが閾値以上かを確かめる。
 * bun の coverageThreshold は全体でしか判定できないため、層ごとの判定はここで行う。
 */
const LCOV_PATH = "coverage/lcov.info";
const THRESHOLD = 0.9;

interface Totals {
  linesFound: number;
  linesHit: number;
  functionsFound: number;
  functionsHit: number;
}

function layerOf(sourcePath: string): string | undefined {
  const match = sourcePath.match(/^src\/([^/]+)\//);
  return match?.[1];
}

function parseLcov(lcov: string): Map<string, Totals> {
  const layers = new Map<string, Totals>();
  for (const record of lcov.split("end_of_record")) {
    const field = (key: string) =>
      Number(record.match(new RegExp(`^${key}:(\\d+)$`, "m"))?.[1] ?? 0);
    const source = record.match(/^SF:(.+)$/m)?.[1];
    const layer = source && layerOf(source);
    if (!layer) continue;

    const totals = layers.get(layer) ?? {
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
    };
    totals.linesFound += field("LF");
    totals.linesHit += field("LH");
    totals.functionsFound += field("FNF");
    totals.functionsHit += field("FNH");
    layers.set(layer, totals);
  }
  return layers;
}

function ratio(hit: number, found: number): number {
  return found === 0 ? 1 : hit / found;
}

const lcovFile = Bun.file(LCOV_PATH);
if (!(await lcovFile.exists())) {
  console.error(`${LCOV_PATH} not found. Run bun test with --coverage first.`);
  process.exit(1);
}

const layers = parseLcov(await lcovFile.text());
const rows = [...layers.entries()]
  .toSorted(([a], [b]) => a.localeCompare(b))
  .map(([layer, t]) => {
    const lines = ratio(t.linesHit, t.linesFound);
    const functions = ratio(t.functionsHit, t.functionsFound);
    return {
      layer,
      lines: `${(lines * 100).toFixed(2)}%`,
      functions: `${(functions * 100).toFixed(2)}%`,
      ok: lines >= THRESHOLD && functions >= THRESHOLD,
    };
  });

console.table(rows);
const failed = rows.filter((row) => !row.ok).map((row) => row.layer);
if (failed.length > 0) {
  console.error(`Coverage below ${THRESHOLD * 100}% in: ${failed.join(", ")}`);
  process.exit(1);
}
