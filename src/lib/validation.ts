import { z } from "zod";

const titleMessage = "Title must be 3 to 120 characters";
const priorityMessage = "Priority must be 1, 2 or 3";
const effortMessage = "Effort must be a whole number from 1 to 5";

const newRequestSchema = z.object({
  title: z.string({ message: titleMessage }).trim().min(3, titleMessage).max(120, titleMessage),
  priority: z
    .number({ message: priorityMessage })
    .int(priorityMessage)
    .min(1, priorityMessage)
    .max(3, priorityMessage),
  skill: z.enum(["api", "ui", "data", "security"], {
    message: "Skill must be api, ui, data or security",
  }),
  effortPoints: z
    .number({ message: effortMessage })
    .int(effortMessage)
    .min(1, effortMessage)
    .max(5, effortMessage),
});

export type NewRequest = z.infer<typeof newRequestSchema>;

type ValidationResult =
  | { ok: true; data: NewRequest }
  | { ok: false; fields: Record<string, string> };

export function validateNewRequest(input: unknown): ValidationResult {
  const result = newRequestSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const name = String(issue.path[0] ?? "body");
    fields[name] ??= issue.message;
  }
  return { ok: false, fields };
}