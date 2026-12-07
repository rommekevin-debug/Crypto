export const NextResponse = {
  json: (data: unknown, init?: ResponseInit) => Response.json(data, init),
  next: () => new Response(null),
  redirect: (url: string | URL) => Response.redirect(url),
};
export type NextRequest = Request;
