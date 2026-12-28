import { connection } from "next/server";
import { createRequest, listRequests } from "@/lib/db";
import { serverError } from "@/lib/server-error";
import { validateNewRequest } from "@/lib/validation";

export async function GET() {
  await connection();
  try {
    return Response.json(listRequests());
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const result = validateNewRequest(body);
  if (!result.ok) {
    return Response.json(
      { error: "Please fix the highlighted fields", fields: result.fields },
      { status: 400 }
    );
  }

  try {
    return Response.json(createRequest(result.data), { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}