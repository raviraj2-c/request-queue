import { connection } from "next/server";
import { listAgents } from "@/lib/db";
import { serverError } from "@/lib/server-error";

export async function GET() {
  await connection();
  try {
    return Response.json(listAgents());
  } catch (error) {
    return serverError(error);
  }
}