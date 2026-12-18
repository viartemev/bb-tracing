import assert from "node:assert/strict";
import { test } from "node:test";
import type { monitorEventLoopDelay } from "node:perf_hooks";
import { loopWindow } from "../src/loop-window.ts";
import { rpcContract } from "../src/contract.ts";

test("no monitor until requested, overlap, rollover, restart and disposal", () => {
  const calls: string[] = [];
  const loop = loopWindow(() => ({
    enable: () => calls.push("on"), disable: () => calls.push("off"),
    count: 7, percentile: () => 22e6, max: 25e6, reset: () => calls.push("reset"),
  } as unknown as ReturnType<typeof monitorEventLoopDelay>));
  assert.deepEqual(loop.take(false), { p99: 0, max: 0, samples: 0 });
  assert.deepEqual(calls, []);
  loop.start();
  loop.start();
  assert.deepEqual(loop.take(true), { p99: 22, max: 25, samples: 7 });
  assert.deepEqual(calls, ["on", "reset"]);
  loop.take(false);
  loop.start();
  loop.stop();
  loop.stop();
  assert.deepEqual(calls, ["on", "reset", "off", "on", "off"]);
});
test("legacy, partial and empty windows validate without inventing latency", () => {
  const schema = rpcContract.overview.output.shape.resources.element;
  const base = { at: "t", rssMb: 1, heapUsedMb: 1, cpuPct: 0, activeTurns: 0, openSpans: 0 };
  for (const eventLoopMs of [{ p99: 0, max: 0, samples: 0 }, { p99: 20, max: 21 }, { p99: 22, max: 32, samples: 235 }]) {
    assert.deepEqual(schema.parse({ ...base, eventLoopMs }), { ...base, eventLoopMs });
  }
});
