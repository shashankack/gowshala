/** Worker root. The HTML app lives on Vercel; this process is the API. */
export function GET() {
  return Response.json({
    name: "gowshala-api",
    health: "/api/v1/health",
    api: "/api/v1",
  });
}
