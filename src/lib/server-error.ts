export function serverError(error: unknown) {
  console.error(error);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}