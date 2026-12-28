import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import seedData from "../../seed.json";
import { randomUUID } from "node:crypto";
import { assign } from "./assign";
import type { NewRequest } from "./validation";
type AgentRow = {
  id: string;
  name: string;
  skills: string;
  capacityPoints: number;
  remainingCapacity: number;
};

const DATA_DIR = path.join(process.cwd(), "data");

const globalStore = globalThis as unknown as { db?: Database.Database };

function createTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacityPoints INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL,
      skill TEXT NOT NULL,
      effortPoints INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      assignedAgentId TEXT REFERENCES agents(id),
      unassignedReason TEXT
    );
  `);
}

function seedIfEmpty(db: Database.Database) {
  const existingAgent = db.prepare("SELECT id FROM agents LIMIT 1").get();
  if (existingAgent) return;

  const insertAgent = db.prepare(`
    INSERT INTO agents (id, name, skills, capacityPoints)
    VALUES (?, ?, ?, ?)
  `);
  const insertRequest = db.prepare(`
    INSERT INTO requests (id, title, priority, skill, effortPoints, createdAt)
    VALUES (@id, @title, @priority, @skill, @effortPoints, @createdAt)
  `);

  for (const agent of seedData.agents) {
    insertAgent.run(agent.id, agent.name, JSON.stringify(agent.skills), agent.capacityPoints);
  }
  for (const request of seedData.requests) {
    insertRequest.run(request);
  }
}

export function getDb() {
  if (globalStore.db) return globalStore.db;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(path.join(DATA_DIR, "app.db"));
  db.pragma("foreign_keys = ON");

  createTables(db);
  db.transaction(() => seedIfEmpty(db)).immediate();

  globalStore.db = db;
  return db;
}

export function listAgents() {
  const rows = getDb()
    .prepare(`
      SELECT
        agents.*,
        agents.capacityPoints - COALESCE(SUM(requests.effortPoints), 0) AS remainingCapacity
      FROM agents
      LEFT JOIN requests ON requests.assignedAgentId = agents.id
      GROUP BY agents.id
      ORDER BY agents.id
    `)
    .all() as AgentRow[];

  return rows.map((row) => ({
    ...row,
    skills: JSON.parse(row.skills) as string[],
  }));
}


export type RequestRow = {
  id: string;
  title: string;
  priority: number;
  skill: string;
  effortPoints: number;
  createdAt: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  unassignedReason: string | null;
};

export function listRequests() {
  return getDb()
    .prepare(`
      SELECT requests.*, agents.name AS assignedAgentName
      FROM requests
      LEFT JOIN agents ON agents.id = requests.assignedAgentId
      ORDER BY requests.priority, requests.createdAt, requests.id
    `)
    .all() as RequestRow[];
}

export function createRequest(input: NewRequest) {
  const request = {
    id: randomUUID(),
    ...input,
    createdAt: new Date().toISOString(),
    assignedAgentId: null,
    unassignedReason: null,
  };

  getDb()
    .prepare(`
      INSERT INTO requests (id, title, priority, skill, effortPoints, createdAt)
      VALUES (@id, @title, @priority, @skill, @effortPoints, @createdAt)
    `)
    .run(request);

  return request;
}

export function runAssignment() {
  const db = getDb();
  const run = db.transaction(() => {
    const results = assign(listAgents(), listRequests());

    const save = db.prepare(`
      UPDATE requests
      SET assignedAgentId = @agentId, unassignedReason = @reason
      WHERE id = @requestId AND assignedAgentId IS NULL
    `);
    for (const result of results) save.run(result);

    const unassigned = results.filter((result) => !result.agentId);
    return {
      assignedCount: results.length - unassigned.length,
      unassignedIds: unassigned.map((result) => result.requestId),
      unassigned: unassigned.map(({ requestId, reason }) => ({ id: requestId, reason })),
    };
  });

  return run.immediate();
}