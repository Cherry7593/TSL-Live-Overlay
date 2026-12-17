import { NextResponse } from "next/server";
import { pingMinecraftServer } from "@/lib/minecraftPing";
import type { PublicServerStatus } from "@/lib/serverStatus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const address = process.env.MINECRAFT_SERVER_ADDRESS?.trim();
  let body: PublicServerStatus;

  if (!address) {
    body = { online: false, checkedAt: new Date().toISOString() };
  } else {
    const status = await pingMinecraftServer(address);
    body = status.online
      ? {
          online: true,
          onlinePlayers: status.onlinePlayers,
          maxPlayers: status.maxPlayers,
          checkedAt: status.checkedAt,
        }
      : { online: false, checkedAt: status.checkedAt };
  }

  return NextResponse.json(body, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
