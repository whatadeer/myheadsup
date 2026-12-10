import { describe, expect, it } from "vitest";
import { labelPipeline, pipelineStatusEntries, statusTone } from "./pipeline";
import type { GroupSummary } from "./types";

describe("pipelineStatusEntries", () => {
  it("orders statuses by severity and puts unknown ones last", () => {
    const summary = {
      pipelineStatuses: { success: 4, weird: 1, failed: 2, none: 3, running: 1 },
    } as unknown as GroupSummary;

    expect(pipelineStatusEntries(summary).map(([status]) => status)).toEqual([
      "failed",
      "running",
      "success",
      "none",
      "weird",
    ]);
  });
});

describe("labelPipeline", () => {
  it("humanizes statuses and handles missing ones", () => {
    expect(labelPipeline("waiting_for_resource")).toBe("waiting for resource");
    expect(labelPipeline(null)).toBe("No pipeline");
    expect(labelPipeline(undefined)).toBe("No pipeline");
  });
});

describe("statusTone", () => {
  it("maps known statuses and warns on anything else", () => {
    expect(statusTone("failed")).toBe("status-failed");
    expect(statusTone("success")).toBe("status-success");
    expect(statusTone("created")).toBe("status-warning");
    expect(statusTone(null)).toBe("status-warning");
  });
});
