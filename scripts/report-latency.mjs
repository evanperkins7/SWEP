import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const directory = process.argv[2] || "test-results";
const prefix = existsSync(join(directory, "latency-cold.json"))
  ? "latency-"
  : "";
const load = (name) =>
  JSON.parse(readFileSync(join(directory, prefix + name + ".json"), "utf8"));
const threshold = 2000;

function summarize(label, values) {
  if (values.some((ms) => !Number.isFinite(ms) || ms < 0))
    throw new Error("Invalid elapsed time in " + label);
  const ordered = values.toSorted((a, b) => a - b);
  const percentile = (fraction) =>
    ordered[Math.ceil(ordered.length * fraction) - 1];
  return {
    observation: label,
    samples: values.length,
    p50_ms: percentile(0.5),
    p95_ms: percentile(0.95),
    max_ms: ordered.at(-1),
    over_2s: values.filter((ms) => ms > threshold).length,
  };
}

const cold = load("cold");
const results = [
  summarize("First room creation", [cold.createToHostMs]),
  summarize("First join", [cold.joinToHostMs]),
];
for (const size of [10, 25, 50]) {
  const { samples, rounds, load: classroom } = load(String(size));
  const warmup = samples.filter((sample) => sample.round === 0);
  const actions = new Set(warmup.map((sample) => sample.action));
  const warm = samples.filter((sample) => sample.round > 0);
  const unique = new Set(
    warm.map((sample) => sample.round + "/" + sample.action),
  );
  if (
    classroom !== size ||
    rounds !== 30 ||
    warmup.length !== 10 ||
    actions.size !== 10 ||
    samples.length !== (rounds + 1) * 10 ||
    warm.some(
      (sample) =>
        !Number.isInteger(sample.round) ||
        sample.round > rounds ||
        !actions.has(sample.action),
    ) ||
    warm.length !== rounds * 10 ||
    unique.size !== warm.length
  )
    throw new Error("Incomplete warm observations for classroom size " + size);
  results.push(
    summarize(
      size + " warmup",
      warmup.map((sample) => sample.milliseconds),
    ),
    summarize(
      size + " active requests",
      warm.map((sample) => sample.milliseconds),
    ),
  );
}
console.table(results);
const misses = results.reduce((sum, row) => sum + row.over_2s, 0);
console.log(
  misses
    ? `NFR02 missed the two-second target on ${misses} observations.`
    : "NFR02 passed for every measured observation.",
);
process.exitCode = misses ? 1 : 0;
