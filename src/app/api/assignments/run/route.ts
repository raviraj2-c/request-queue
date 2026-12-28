import { runAssignment } from "@/lib/db";
import { serverError } from "@/lib/server-error";

export async function POST() {
  try {
    return Response.json(runAssignment());
  } catch (error) {
    return serverError(error);
  }
}