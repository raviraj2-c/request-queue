export type Agent = {
  id: string;
  skills: string[];
  capacityPoints: number;
};

export type WorkRequest = {
  id: string;
  priority: number;
  skill: string;
  effortPoints: number;
  createdAt: string;
  assignedAgentId: string | null;
};

export type AssignmentResult = {
  requestId: string;
  agentId: string | null;
  reason: "no_matching_skill" | "no_capacity" | null;
};

function compareText(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function assign(agents: Agent[], requests: WorkRequest[]): AssignmentResult[] {
  const remaining = new Map<string, number>();
  for (const agent of agents) {
    remaining.set(agent.id, agent.capacityPoints);
  }
  for (const request of requests) {
    if (!request.assignedAgentId) continue;
    const current = remaining.get(request.assignedAgentId) ?? 0;
    remaining.set(request.assignedAgentId, current - request.effortPoints);
  }

  const capacityOf = (agent: Agent) => remaining.get(agent.id) ?? 0;

  const queue = requests
    .filter((request) => !request.assignedAgentId)
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        compareText(a.id, b.id)
    );

  const results: AssignmentResult[] = [];

  for (const request of queue) {
    const skilled = agents.filter((agent) => agent.skills.includes(request.skill));
    if (skilled.length === 0) {
      results.push({ requestId: request.id, agentId: null, reason: "no_matching_skill" });
      continue;
    }

    const best = skilled
      .filter((agent) => capacityOf(agent) >= request.effortPoints)
      .sort((a, b) => capacityOf(b) - capacityOf(a) || compareText(a.id, b.id))[0];

    if (!best) {
      results.push({ requestId: request.id, agentId: null, reason: "no_capacity" });
      continue;
    }

    remaining.set(best.id, capacityOf(best) - request.effortPoints);
    results.push({ requestId: request.id, agentId: best.id, reason: null });
  }

  return results;
}