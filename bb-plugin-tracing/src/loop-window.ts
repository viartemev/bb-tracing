import { monitorEventLoopDelay } from "node:perf_hooks";

// Preserve 20 ms resolution. Idle minutes cover only the last five seconds.
// Start immediately on activity and never disable mid-turn at the boundary.
export function loopWindow(create = () => monitorEventLoopDelay({ resolution: 20 })) {
  let loop: ReturnType<typeof create> | undefined;
  function start() {
    if (loop) return;
    loop = create();
    loop.enable();
  }
  function stop() {
    loop?.disable();
    // Re-enabling the same histogram can record the disabled gap.
    loop = undefined;
  }
  function take(active: boolean) {
    const reading = loop && loop.count > 0 ? {
      p99: Math.round(loop.percentile(99) / 1e6),
      max: Math.round(loop.max / 1e6),
      samples: loop.count,
    } : { p99: 0, max: 0, samples: 0 }; // Node empty histogram, compatible with legacy readers
    if (active) loop?.reset();
    else stop();
    return reading;
  }
  return { start, stop, take };
}
