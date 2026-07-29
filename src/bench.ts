import { performance } from "node:perf_hooks";

import { scoreAll } from "./vectors.ts";
import type { ScoredItem, VectorSet } from "./vectors.ts";

export interface BenchResult {
  iterations: number;
  p50: number;
  p95: number;
  p99: number;
  min: number;
  max: number;
  top: ScoredItem[];
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) {
    return 0;
  }
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  const index = Math.min(Math.max(rank, 0), sorted.length - 1);
  return sorted[index];
}

export function runBenchmark(set: VectorSet, iterations: number): BenchResult {
  if (!Number.isInteger(iterations) || iterations < 1) {
    throw new RangeError("iterations must be a positive integer");
  }
  const samples: number[] = [];
  let top: ScoredItem[] = [];
  for (let i = 0; i < iterations; i += 1) {
    const started = performance.now();
    top = scoreAll(set);
    samples.push(performance.now() - started);
  }
  const sorted = [...samples].sort((left, right) => left - right);
  return {
    iterations,
    p50: round(percentile(sorted, 50)),
    p95: round(percentile(sorted, 95)),
    p99: round(percentile(sorted, 99)),
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1]),
    top,
  };
}

export function formatResult(result: BenchResult, limit: number): string {
  const shown = result.top.slice(0, Math.max(limit, 0));
  const lines: string[] = [
    `iterations: ${result.iterations}`,
    `p50 ${result.p50}ms  p95 ${result.p95}ms  p99 ${result.p99}ms`,
    `min ${result.min}ms  max ${result.max}ms`,
    "",
    `top ${shown.length} of ${result.top.length}`,
  ];
  shown.forEach((item, index) => {
    const rank = String(index + 1).padStart(2, " ");
    lines.push(`${rank}. ${item.id.padEnd(16, " ")} ${item.score.toFixed(6)}`);
  });
  return lines.join("\n");
}
