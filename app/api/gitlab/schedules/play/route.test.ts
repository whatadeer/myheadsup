import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/gitlab", () => ({
  getGitLabConfigError: vi.fn(),
  playPipelineSchedule: vi.fn(),
}));

vi.mock("@/lib/server-log", () => ({
  logServerDebug: vi.fn(),
  logServerError: vi.fn(),
}));

const { getGitLabConfigError, playPipelineSchedule } = await import("@/lib/gitlab");
const { POST } = await import("./route");

function postJson(body: unknown) {
  return new Request("http://localhost/api/gitlab/schedules/play", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/gitlab/schedules/play", () => {
  beforeEach(() => {
    vi.mocked(getGitLabConfigError).mockReset().mockReturnValue(null);
    vi.mocked(playPipelineSchedule).mockReset().mockResolvedValue(undefined as never);
  });

  it("triggers the schedule for valid numeric or numeric-string ids", async () => {
    const response = await POST(postJson({ projectId: "12", scheduleId: 34 }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ message: "Pipeline schedule triggered." });
    expect(playPipelineSchedule).toHaveBeenCalledWith(12, 34, null);
  });

  it.each([
    [{ projectId: 0, scheduleId: 1 }],
    [{ projectId: 1.5, scheduleId: 1 }],
    [{ projectId: 1, scheduleId: "abc" }],
    [{ projectId: 1 }],
  ])("rejects invalid ids %j with 400", async (body) => {
    const response = await POST(postJson(body));

    expect(response.status).toBe(400);
    expect(playPipelineSchedule).not.toHaveBeenCalled();
  });

  it("returns 503 when GitLab is not configured", async () => {
    vi.mocked(getGitLabConfigError).mockReturnValue("Missing GITLAB_TOKEN.");

    const response = await POST(postJson({ projectId: 1, scheduleId: 2 }));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ message: "Missing GITLAB_TOKEN." });
    expect(playPipelineSchedule).not.toHaveBeenCalled();
  });

  it("returns 500 with the error message when GitLab fails", async () => {
    vi.mocked(playPipelineSchedule).mockRejectedValue(new Error("GitLab is down"));

    const response = await POST(postJson({ projectId: 1, scheduleId: 2 }));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ message: "GitLab is down" });
  });
});
