import { describe, expect, it } from "vitest";
import { createConcurrencyLimiter } from "./concurrency-limit";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createConcurrencyLimiter", () => {
  it("never runs more than the limit at once and runs queued tasks in order", async () => {
    const runWithLimit = createConcurrencyLimiter(2);
    const gates = [deferred<void>(), deferred<void>(), deferred<void>(), deferred<void>()] as const;
    const started: number[] = [];
    let active = 0;
    let peak = 0;

    const results = [...gates].map((gate, index) =>
      runWithLimit(async () => {
        started.push(index);
        active += 1;
        peak = Math.max(peak, active);
        await gate.promise;
        active -= 1;
        return index * 10;
      }),
    );

    await Promise.resolve();
    expect(started).toEqual([0, 1]);

    gates[1].resolve();
    await results[1];
    await Promise.resolve();
    expect(started).toEqual([0, 1, 2]);

    gates[0].resolve();
    gates[2].resolve();
    gates[3].resolve();

    await expect(Promise.all(results)).resolves.toEqual([0, 10, 20, 30]);
    expect(started).toEqual([0, 1, 2, 3]);
    expect(peak).toBe(2);
  });

  it("releases its slot when a task fails", async () => {
    const runWithLimit = createConcurrencyLimiter(1);

    await expect(runWithLimit(async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    await expect(runWithLimit(async () => "next")).resolves.toBe("next");
  });
});
