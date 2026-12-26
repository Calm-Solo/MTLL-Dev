import { auth } from "@/lib/auth/server";
import { getSignupStatus, withSignupLock } from "@/lib/leaderboard/signup-cap";

const handlers = auth.handler();

type RouteContext = {
  params: { path: string[] } | Promise<{ path: string[] }>;
};

async function resolveParams(context: RouteContext) {
  return await context.params;
}

function isSignupPath(path: string[]) {
  return path[0] === "sign-up";
}

export async function GET(request: Request, context: RouteContext) {
  const params = await resolveParams(context);
  return handlers.GET(request, { params: Promise.resolve(params) });
}

export async function POST(request: Request, context: RouteContext) {
  const params = await resolveParams(context);
  if (!isSignupPath(params.path)) {
    return handlers.POST(request, { params: Promise.resolve(params) });
  }

  return withSignupLock(async () => {
    const status = await getSignupStatus();
    if (!status.open) {
      return Response.json(
        { message: "Sign-ups are closed.", code: "SIGNUPS_CLOSED" },
        { status: 403 }
      );
    }
    return handlers.POST(request, { params: Promise.resolve(params) });
  });
}

export async function PUT(request: Request, context: RouteContext) {
  const params = await resolveParams(context);
  return handlers.PUT(request, { params: Promise.resolve(params) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const params = await resolveParams(context);
  return handlers.PATCH(request, { params: Promise.resolve(params) });
}

export async function DELETE(request: Request, context: RouteContext) {
  const params = await resolveParams(context);
  return handlers.DELETE(request, { params: Promise.resolve(params) });
}
