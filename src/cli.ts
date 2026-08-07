import { pathToFileURL } from "node:url";

import { formatResult, runBenchmark } from "./bench.ts";
import { loadVectorSet, VectorFormatError } from "./vectors.ts";

export interface Options {
  file: string;
  iters: number;
  top: number;
}

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

const USAGE = [
  "usage: vbench <vectors.json> [--iters 200] [--top 5]",
  "",
  "  --iters <n>   scoring passes to time (default 100)",
  "  --top <n>     ranked items to print (default 5)",
  "  --help        print this message",
].join("\n");

function positiveInt(flag: string, raw: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new UsageError(`${flag} expects a positive integer, got "${raw}"`);
  }
  return value;
}

export function parseArgs(argv: string[]): Options {
  let file = "";
  let iters = 100;
  let top = 5;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--iters") {
      const raw = argv[i + 1];
      if (raw === undefined) {
        throw new UsageError("--iters expects a value");
      }
      iters = positiveInt("--iters", raw);
      i += 1;
    } else if (arg === "--top") {
      const raw = argv[i + 1];
      if (raw === undefined) {
        throw new UsageError("--top expects a value");
      }
      top = positiveInt("--top", raw);
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown flag: ${arg}`);
    } else if (file === "") {
      file = arg;
    } else {
      throw new UsageError(`unexpected argument: ${arg}`);
    }
  }
  if (file === "") {
    throw new UsageError("missing vectors file");
  }
  return { file, iters, top };
}

export async function main(argv: string[]): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(error.message);
      console.error(USAGE);
      return 2;
    }
    throw error;
  }
  try {
    const set = await loadVectorSet(options.file);
    const result = runBenchmark(set, options.iters);
    console.log(formatResult(result, options.top));
    return 0;
  } catch (error) {
    if (error instanceof VectorFormatError || error instanceof RangeError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = await main(process.argv.slice(2));
}
