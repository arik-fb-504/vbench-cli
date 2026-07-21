import { readFile } from "node:fs/promises";

export interface VectorRecord {
  id: string;
  values: number[];
}

export interface VectorSet {
  query: number[];
  items: VectorRecord[];
}

export interface ScoredItem {
  id: string;
  score: number;
}

export class VectorFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VectorFormatError";
  }
}

function asNumberArray(value: unknown, label: string): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new VectorFormatError(`${label} must be a non-empty array of numbers`);
  }
  const out: number[] = [];
  for (const entry of value) {
    if (typeof entry !== "number" || !Number.isFinite(entry)) {
      throw new VectorFormatError(`${label} contains a non-numeric value`);
    }
    out.push(entry);
  }
  return out;
}

export function parseVectorSet(raw: unknown): VectorSet {
  if (typeof raw !== "object" || raw === null) {
    throw new VectorFormatError("document must be a JSON object");
  }
  const doc = raw as Record<string, unknown>;
  const query = asNumberArray(doc.query, "query");
  if (!Array.isArray(doc.items) || doc.items.length === 0) {
    throw new VectorFormatError("items must be a non-empty array");
  }
  const items: VectorRecord[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < doc.items.length; index += 1) {
    const entry = doc.items[index];
    if (typeof entry !== "object" || entry === null) {
      throw new VectorFormatError(`items[${index}] must be an object`);
    }
    const record = entry as Record<string, unknown>;
    const id = record.id;
    if (typeof id !== "string" || id.length === 0) {
      throw new VectorFormatError(`items[${index}].id must be a non-empty string`);
    }
    if (seen.has(id)) {
      throw new VectorFormatError(`duplicate item id: ${id}`);
    }
    seen.add(id);
    const values = asNumberArray(record.values, `items[${index}].values`);
    if (values.length !== query.length) {
      throw new VectorFormatError(`items[${index}].values has length ${values.length}, expected ${query.length}`);
    }
    items.push({ id, values });
  }
  return { query, items };
}

export async function loadVectorSet(path: string): Promise<VectorSet> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    throw new VectorFormatError(`cannot read ${path}`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new VectorFormatError(`${path} is not valid JSON`);
  }
  return parseVectorSet(raw);
}

export function dot(left: number[], right: number[]): number {
  let total = 0;
  for (let i = 0; i < left.length; i += 1) {
    total += left[i] * right[i];
  }
  return total;
}

export function norm(values: number[]): number {
  return Math.sqrt(dot(values, values));
}

export function cosine(query: number[], values: number[]): number {
  const queryNorm = norm(query);
  const valueNorm = norm(values);
  if (queryNorm === 0 || valueNorm === 0) {
    return 0;
  }
  return dot(query, values) / (queryNorm * valueNorm);
}

export function scoreAll(set: VectorSet): ScoredItem[] {
  const scored: ScoredItem[] = [];
  for (const item of set.items) {
    scored.push({ id: item.id, score: cosine(set.query, item.values) });
  }
  scored.sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));
  return scored;
}
