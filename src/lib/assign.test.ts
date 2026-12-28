import { describe, expect, test } from "vitest";
import seed from "../../seed.json";
import { assign, type WorkRequest } from "./assign";

function makeRequest(changes: Partial<WorkRequest> = {}): WorkRequest {
  return {
    id: "R1",
    priority: 1,
    skill: "api",
    effortPoints: 2,
    createdAt: "2026-01-01T09:00:00Z",
    assignedAgentId: null,
    ...changes,
  };
}

const seedRequests: WorkRequest[] = seed.requests.map((request) => ({
  ...request,
  assignedAgentId: null,
}));

describe("assign", () => {
  test("gives no_matching_skill when nobody has the skill", () => {
    const agents = [{ id: "A1", skills: ["ui"], capacityPoints: 5 }];
    expect(assign(agents, [makeRequest()])).toEqual([
      { requestId: "R1", agentId: null, reason: "no_matching_skill" },
    ]);
  });

  test("gives no_capacity when existing work fills the agent", () => {
    const agents = [{ id: "A1", skills: ["api"], capacityPoints: 3 }];
    const requests = [
      makeRequest({ id: "R1", assignedAgentId: "A1" }),
      makeRequest({ id: "R2" }),
    ];
    expect(assign(agents, requests)).toEqual([
      { requestId: "R2", agentId: null, reason: "no_capacity" },
    ]);
  });

  test("breaks a tie by lowest agent ID", () => {
    const agents = [
      { id: "A2", skills: ["api"], capacityPoints: 5 },
      { id: "A1", skills: ["api"], capacityPoints: 5 },
    ];
    expect(assign(agents, [makeRequest()])[0].agentId).toBe("A1");
  });

  test("assigns the seed data correctly", () => {
    const outcome = Object.fromEntries(
      assign(seed.agents, seedRequests).map((r) => [r.requestId, r.agentId ?? r.reason])
    );
    expect(outcome).toEqual({
      R101: "A2",
      R102: "A1",
      R103: "A3",
      R104: "A2",
      R105: "no_matching_skill",
      R106: "no_capacity",
      R107: "A1",
      R108: "no_capacity",
      R109: "A2",
    });
  });

  test("a second run assigns nothing new", () => {
    const first = assign(seed.agents, seedRequests);
    const afterFirst = seedRequests.map((request) => ({
      ...request,
      assignedAgentId: first.find((r) => r.requestId === request.id)?.agentId ?? null,
    }));

    const second = assign(seed.agents, afterFirst);
    expect(second.map((r) => r.requestId)).toEqual(["R105", "R106", "R108"]);
    expect(second.every((r) => r.agentId === null)).toBe(true);
  });
});