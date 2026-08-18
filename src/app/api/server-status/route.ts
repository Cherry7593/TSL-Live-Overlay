import { NextResponse } from "next/server";
import { pingMinecraftServer } from "@/lib/minecraftPing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVER_ADDRESS =
  process.env.MINECRAFT_SERVER_ADDRESS?.trim() || "mc.example.com";

export async function GET() {
  const status = await pingMinecraftServer(SERVER_ADDRESS);

  return NextResponse.json(status, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
