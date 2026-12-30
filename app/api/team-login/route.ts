import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

const TEAM_EMAIL = "team-access@ngo-grant-finder.example.com";

export async function POST(request: NextRequest) {
  try {
    const expected = process.env.GRANT_FINDER_TEAM_PASSWORD;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!expected || !url || !publishableKey || !serviceKey) {
      return NextResponse.json({ error: "Team access is not configured yet. Contact the app administrator." }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const supplied = typeof body.password === "string" ? body.password : "";
    const suppliedBytes = Buffer.from(supplied, "utf8");
    const expectedBytes = Buffer.from(expected, "utf8");
    const matches = suppliedBytes.length === expectedBytes.length && timingSafeEqual(suppliedBytes, expectedBytes);

    if (!matches) {
      return NextResponse.json({ error: "Incorrect team password." }, { status: 401 });
    }

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const publicClient = createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const { data: usersData, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;

    let teamUser = usersData.users.find((user) => user.email?.toLowerCase() === TEAM_EMAIL);
    if (!teamUser) {
      const { data, error } = await admin.auth.admin.createUser({
        email: TEAM_EMAIL,
        password: expected,
        email_confirm: true,
        user_metadata: { account_type: "shared_team", application: "NGO Grant Finder" },
      });
      if (error) throw error;
      teamUser = data.user;
    } else {
      const { error } = await admin.auth.admin.updateUserById(teamUser.id, { password: expected });
      if (error) throw error;
    }

    const { data, error } = await publicClient.auth.signInWithPassword({ email: TEAM_EMAIL, password: expected });
    if (error || !data.session) throw error || new Error("Could not create a team session.");

    return NextResponse.json({ session: data.session }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Grant Finder team sign-in failed:", error);
    return NextResponse.json({ error: "Team sign-in could not be completed. Please try again." }, { status: 500 });
  }
}
