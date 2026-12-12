import test from "node:test";
import assert from "node:assert/strict";

import { cosine, loadVectorSet, parseVectorSet, scoreAll, VectorFormatError } from "../src/vectors.ts";
import { formatResult, percentile, runBenchmark } from "../src/bench.ts";
import { main, parseArgs, UsageError } from "../src/cli.ts";

const sample = {
  query: [1, 0, 0],
  items: [
    { id: "north", values: [1, 0, 0] },
    { id: "east", values: [0, 1, 0] },
    { id: "diag", values: [1, 1, 0] },
  ],
};

test("cosine is 1 for identical vectors", () => {
  assert.equal(cosine([2, 0], [5, 0]), 1);
});

test("cosine is 0 for orthogonal and zero vectors", () => {
  assert.equal(cosine([1, 0], [0, 1]), 0);
  assert.equal(cosine([0, 0], [1, 1]), 0);
});

test("scoreAll ranks the closest item first", () => {
  const ranked = scoreAll(parseVectorSet(sample));
  assert.equal(ranked[0].id, "north");
  assert.equal(ranked[1].id, "diag");
});

test("parseVectorSet rejects duplicate ids", () => {
  const bad = { query: [1], items: [{ id: "a", values: [1] }, { id: "a", values: [2] }] };
  assert.throws(() => parseVectorSet(bad), VectorFormatError);
});

test("parseVectorSet rejects length mismatches", () => {
  const bad = { query: [1, 2], items: [{ id: "a", values: [1] }] };
  assert.throws(() => parseVectorSet(bad), /length/);
});

test("loadVectorSet reports a missing file", async () => {
  await assert.rejects(loadVectorSet("missing.json"), VectorFormatError);
});

test("percentile clamps to the sample range", () => {
  assert.equal(percentile([4], 95), 4);
  assert.equal(percentile([1, 2, 3, 4], 50), 2);
  assert.equal(percentile([1, 2, 3, 4], 100), 4);
});

test("runBenchmark rejects zero iterations", () => {
  assert.throws(() => runBenchmark(parseVectorSet(sample), 0), RangeError);
});

test("runBenchmark keeps the top item stable", () => {
  const result = runBenchmark(parseVectorSet(sample), 5);
  assert.equal(result.iterations, 5);
  assert.equal(result.top[0].id, "north");
});

test("formatResult trims the ranked list to the limit", () => {
  const text = formatResult(runBenchmark(parseVectorSet(sample), 2), 2);
  assert.match(text, /top 2 of 3/);
});

test("parseArgs reads flags and defaults", () => {
  assert.deepEqual(parseArgs(["vectors.json"]), { file: "vectors.json", iters: 100, top: 5 });
  assert.deepEqual(parseArgs(["v.json", "--iters", "200", "--top", "3"]), { file: "v.json", iters: 200, top: 3 });
  assert.throws(() => parseArgs(["vectors.json", "--iters", "0"]), UsageError);
  assert.throws(() => parseArgs(["vectors.json", "--nope"]), UsageError);
});

test("main returns 0 for help and 2 for missing args", async () => {
  assert.equal(await main(["--help"]), 0);
  assert.equal(await main([]), 2);
});
