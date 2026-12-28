"use client";

import { useState, type FormEvent } from "react";
import { validateNewRequest } from "@/lib/validation";

const inputClass = "mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2";

export function AddRequestForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setFields({});
    setError("");
    setSuccess("");

    const result = validateNewRequest({
      title: values.get("title"),
      priority: Number(values.get("priority")),
      skill: values.get("skill"),
      effortPoints: Number(values.get("effortPoints")),
    });
    if (!result.ok) {
      setFields(result.fields);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setFields(data.fields ?? {});
        setError(data.error);
        return;
      }
      form.reset();
      setSuccess(`Added "${data.title}".`);
      await onCreated();
    } catch {
      setError("Could not add the request. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded border border-slate-300 bg-white p-4">
      <h2 className="text-lg font-semibold">Add a request</h2>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="sm:col-span-3">
          Title
          <input
            name="title"
            className={inputClass}
            aria-invalid={Boolean(fields.title)}
            aria-describedby="title-error"
          />
          <span id="title-error" className="text-sm text-red-700">{fields.title}</span>
        </label>

        <label>
          Priority
          <select name="priority" defaultValue="2" className={inputClass}>
            <option value="1">1 (highest)</option>
            <option value="2">2</option>
            <option value="3">3 (lowest)</option>
          </select>
          <span className="text-sm text-red-700">{fields.priority}</span>
        </label>

        <label>
          Skill
          <select name="skill" className={inputClass}>
            <option value="api">api</option>
            <option value="ui">ui</option>
            <option value="data">data</option>
            <option value="security">security</option>
          </select>
          <span className="text-sm text-red-700">{fields.skill}</span>
        </label>

        <label>
          Effort points
          <select name="effortPoints" className={inputClass}>
            {[1, 2, 3, 4, 5].map((points) => (
              <option key={points} value={points}>{points}</option>
            ))}
          </select>
          <span className="text-sm text-red-700">{fields.effortPoints}</span>
        </label>
      </div>

      <button
        disabled={saving}
        className="mt-4 rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50"
      >
        {saving ? "Adding..." : "Add request"}
      </button>

      <div aria-live="polite" className="mt-2 text-sm">
        {error && <p className="text-red-700">{error}</p>}
        {success && <p className="text-green-800">{success}</p>}
      </div>
    </form>
  );
}