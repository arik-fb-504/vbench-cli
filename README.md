# vbench-cli

`vbench-cli` is a small latency bench for cosine similarity scoring. Hand it a
query vector plus a few candidate vectors, and it scores every candidate, times
the whole pass repeatedly, then prints the p50/p95/p99 spread.

It is erasable TypeScript on Node 22 built-ins, so there is nothing to install.

## Quick start

```sh
git clone https://github.com/arik-fb-504/vbench-cli
cd vbench-cli
node --experimental-strip-types src/cli.ts vectors.json --iters 200
```

Sample `vectors.json`:

```json
{
  "query": [0.2, 0.9, 0.1],
  "items": [
    { "id": "doc-a", "values": [0.1, 0.8, 0.2] },
    { "id": "doc-b", "values": [0.9, 0.1, 0.0] },
    { "id": "doc-c", "values": [0.2, 0.7, 0.4] }
  ]
}
```

Output:

```
iterations: 200
p50 0.041ms  p95 0.062ms  p99 0.081ms
min 0.033ms  max 0.194ms

top 3 of 3
 1. doc-a            0.994512
 2. doc-c            0.971825
 3. doc-b            0.230940
```

## Flags

| flag | default | what it does |
| --- | --- | --- |
| `--iters <n>` | `100` | number of timed scoring passes |
| `--top <n>` | `5` | ranked items printed |
| `--help` | - | print usage and exit 0 |

The only positional argument is the path to the vectors file.

## Exit codes

| code | meaning |
| --- | --- |
| `0` | benchmark finished |
| `1` | file missing, not JSON, or badly shaped |
| `2` | bad flags, e.g. `--iters 0` or an unknown option |

## Tests

```sh
node --test --experimental-strip-types tests/
```

The suite covers cosine edge cases, the percentile helper and argument parsing.
