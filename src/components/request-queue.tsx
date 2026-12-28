"use client";

import { useEffect, useState } from "react";
import type { RequestRow } from "@/lib/db";
import { AddRequestForm } from "./add-request-form";

type RunResult = {
  assignedCount: number;
  unassigned: { id: string; reason: string }[];
};

const reasonText: Record<string, string> = {
  no_matching_skill: "No agent has this skill",
  no_capacity: "No skilled agent has enough capacity",
};

const LOAD_ERROR = "Could not load the requests.";

async function fetchRequests(): Promise<RequestRow[]> {
  const res = await fetch("/api/requests");
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

function assignmentText(request: RequestRow) {
  if (request.assignedAgentName) return request.assignedAgentName;
  if (request.unassignedReason) {
    return reasonText[request.unassignedReason] ?? request.unassignedReason;
  }
  return "Not processed yet";
}

export function RequestQueue() {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [priority, setPriority] = useState("all");
  const [assignment, setAssignment] = useState("all");
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState("");

  useEffect(() => {
    fetchRequests()
      .then(setRequests)
      .catch(() => setLoadError(LOAD_ERROR))
      .finally(() => setLoading(false));
  }, []);

  async function reload() {
    try {
      setRequests(await fetchRequests());
      setLoadError("");
    } catch {
      setLoadError(LOAD_ERROR);
    }
  }

  async function handleRun() {
    setRunning(true);
    setRunError("");
    setRunResult(null);
    try {
      const res = await fetch("/api/assignments/run", { method: "POST" });
      if (!res.ok) throw new Error("Run failed");
      setRunResult(await res.json());
      await reload();
    } catch {
      setRunError("Could not run the assignment. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  const visible = requests.filter((request) => {
    if (priority !== "all" && request.priority !== Number(priority)) return false;
    if (assignment === "assigned") return Boolean(request.assignedAgentId);
    if (assignment === "unassigned") return !request.assignedAgentId;
    return true;
  });

  const titleOf = (id: string) => requests.find((r) => r.id === id)?.title ?? id;

  return (
    <div className="space-y-6">
      <AddRequestForm onCreated={reload} />

      <section>
        <div className="flex flex-wrap items-end gap-3">
          <label>
            Priority
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="mt-1 block rounded border border-slate-400 bg-white px-3 py-2"
            >
              <option value="all">All</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </label>

          <label>
            Assignment
            <select
              value={assignment}
              onChange={(event) => setAssignment(event.target.value)}
              className="mt-1 block rounded border border-slate-400 bg-white px-3 py-2"
            >
              <option value="all">All</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </label>

          <button
            onClick={handleRun}
            disabled={running || loading}
            className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
          >
            {running ? "Running..." : "Run assignment"}
          </button>
        </div>

        <div aria-live="polite" className="mt-3">
          {runError && <p className="text-red-700">{runError}</p>}
          {runResult && (
            <div className="rounded border border-blue-300 bg-blue-50 p-3">
              <p className="font-semibold">
                {runResult.assignedCount} assigned, {runResult.unassigned.length} not assigned
              </p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {runResult.unassigned.map(({ id, reason }) => (
                  <li key={id}>{titleOf(id)}: {reasonText[reason] ?? reason}</li>
                ))}
              </ul>
            </div>
          )}
          {loadError && (
            <p className="text-red-700">
              {loadError}{" "}
              <button onClick={reload} className="underline">Try again</button>
            </p>
          )}
        </div>

        {loading && <p className="mt-4">Loading requests...</p>}

        {!loading && !loadError && visible.length === 0 && (
          <p className="mt-4">No requests match these filters.</p>
        )}

        {visible.length > 0 && (
          <>
            <p className="mt-4 text-sm text-slate-600">
              Showing {visible.length} of {requests.length}
            </p>

            {/* cards on small screens, table on larger ones */}
            <ul className="mt-2 space-y-3 md:hidden">
              {visible.map((request) => (
                <li key={request.id} className="rounded border border-slate-300 bg-white p-3">
                  <p className="font-semibold break-words">{request.title}</p>
                  <p className="text-sm text-slate-600">
                    Priority {request.priority} · {request.skill} · Effort {request.effortPoints}
                  </p>
                  <p className="mt-1 text-sm">{assignmentText(request)}</p>
                </li>
              ))}
            </ul>

            <table className="mt-2 hidden w-full border border-slate-300 bg-white text-left md:table">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Request</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Skill</th>
                  <th className="p-3">Effort</th>
                  <th className="p-3">Agent or reason</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((request) => (
                  <tr key={request.id} className="border-t border-slate-200">
                    <td className="p-3">{request.title}</td>
                    <td className="p-3">{request.priority}</td>
                    <td className="p-3">{request.skill}</td>
                    <td className="p-3">{request.effortPoints}</td>
                    <td className="p-3">{assignmentText(request)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}