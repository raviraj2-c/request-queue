# Request Queue

A small app that lists work requests and assigns them to agents by skill, priority and remaining capacity. It uses Next.js, TypeScript and SQLite.

![Request queue after running the assignment](docs/queue.png)

## Setup and run

Requires Node.js 22 or newer. No login or external service is needed.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm test` | Runs the automated tests |
| `npm run lint` | Checks the code style |
| `npm run build` | Creates a production build |
| `npm start` | Runs the production build |

The database is created at `data/app.db` and filled from `seed.json` on first use. To reset it, stop the server and delete the `data` folder.

## API routes

| Method | Route | Purpose | Success |
|---|---|---|---|
| GET | `/api/agents` | List agents | 200 |
| GET | `/api/requests` | List requests with their assigned agent or unassigned reason | 200 |
| POST | `/api/requests` | Create a request | 201 |
| POST | `/api/assignments/run` | Run the assignment | 200 |

Bad input returns 400 with a message for each invalid field. Unexpected errors return 500.

Example body for creating a request:

```json
{ "title": "Fix login page", "priority": 1, "skill": "ui", "effortPoints": 2 }
```

Example response from the first assignment run on the seed data:

```json
{
  "assignedCount": 6,
  "unassignedIds": ["R105", "R106", "R108"],
  "unassigned": [
    { "id": "R105", "reason": "no_matching_skill" },
    { "id": "R106", "reason": "no_capacity" },
    { "id": "R108", "reason": "no_capacity" }
  ]
}
```

## Design Notes

### Data model

- **agents:** `id`, `name`, `skills`, `capacityPoints`. Skills are stored as JSON text because SQLite has no list type.
- **requests:** `id`, `title`, `priority`, `skill`, `effortPoints`, `createdAt`, `assignedAgentId`, `unassignedReason`. The last two are empty until the assignment runs.

Remaining capacity is not stored. It is calculated from existing assignments, so the two cannot disagree.

### Assignment algorithm

The logic is a pure function in `src/lib/assign.ts`, separate from the database, so it is easy to test.

1. Start with each agent's capacity and subtract the effort of requests already assigned to them.
2. Take only unassigned requests, sorted by priority, then `createdAt`, then ID.
3. For each request, find the agents with the required skill. If there are none, record `no_matching_skill`.
4. Keep the agents with enough remaining capacity. If there are none, record `no_capacity`.
5. Choose the agent with the most capacity left afterwards. If there is a tie, choose the lowest agent ID.

Reading the data and saving the results happen in one database transaction, so two runs cannot use the same capacity. Existing assignments are never changed.

### Assumptions

- Priority 1 is the most urgent.
- Capacity is a fixed total. It is not freed, because requests cannot be marked as finished.
- Requests left unassigned are tried again on the next run.
- IDs are compared as text, so `A10` comes before `A2`.
- The title is trimmed before its length is checked.

### One improvement with more time

I would let users mark a request as complete. This would free the agent's capacity, so waiting requests could be assigned on the next run.

## AI use

I used Claude (Anthropic) to understand the parts I found difficultin in this project myself and made the readme.

## Time spent

About TODO hours.

## Incomplete items

All the required features are complete. These are the known limits:

- The API routes and interface were checked in a browser, but have no automated tests. The automated tests cover the assignment rules and validation.
- Requests cannot be edited, deleted or marked as complete.