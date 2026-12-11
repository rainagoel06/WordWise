import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, toPublicUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" };

  if (!token) {
    return NextResponse.json({ user: null }, { headers });
  }

  const user = await getSessionUser(token);
  if (!user) {
    return NextResponse.json({ user: null }, { headers });
  }

  return NextResponse.json({ user: toPublicUser(user) }, { headers });
}
