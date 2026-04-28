export async function GET() {
  return Response.json({
    ok: true,
    app: "hibiscus",
    provider: "featherless",
  });
}
