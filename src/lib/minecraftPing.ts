import { resolveSrv } from "node:dns/promises";
import { Socket } from "node:net";

export type MinecraftServerPingResult = {
  address: string;
  online: true;
  /** 服务器响应里缺失时为 null，不当成 0 人。 */
  onlinePlayers: number | null;
  maxPlayers: number | null;
  latency: number;
  version?: string;
  motd?: string;
  checkedAt: string;
};

export type MinecraftServerOfflineResult = {
  address: string;
  online: false;
  onlinePlayers: 0;
  maxPlayers: 0;
  error: string;
  checkedAt: string;
};

export type MinecraftServerStatus =
  | MinecraftServerPingResult
  | MinecraftServerOfflineResult;

type ResolvedTarget = {
  address: string;
  connectHost: string;
  port: number;
};

type StatusResponse = {
  version?: {
    name?: string;
  };
  players?: {
    online?: number;
    max?: number;
  };
  description?: unknown;
};

const DEFAULT_MINECRAFT_PORT = 25565;
const STATUS_PROTOCOL_VERSION = 767;
const SRV_LOOKUP_TIMEOUT_MS = 1200;
const SOCKET_TIMEOUT_MS = 5000;

export async function pingMinecraftServer(
  address: string,
): Promise<MinecraftServerStatus> {
  const checkedAt = new Date().toISOString();

  try {
    const target = await resolveMinecraftTarget(address);
    const startedAt = Date.now();
    const response = await requestStatus(target);

    return {
      address: target.address,
      online: true,
      onlinePlayers: response.players?.online ?? null,
      maxPlayers: response.players?.max ?? null,
      latency: Date.now() - startedAt,
      version: response.version?.name,
      motd: flattenMotd(response.description),
      checkedAt,
    };
  } catch (error) {
    return {
      address,
      online: false,
      onlinePlayers: 0,
      maxPlayers: 0,
      error: error instanceof Error ? error.message : "Unknown ping error",
      checkedAt,
    };
  }
}

async function resolveMinecraftTarget(address: string): Promise<ResolvedTarget> {
  const [host, portText] = address.split(":");

  if (portText) {
    return {
      address,
      connectHost: host,
      port: Number(portText),
    };
  }

  try {
    const [record] = (
      await withTimeout(
        resolveSrv(`_minecraft._tcp.${host}`),
        SRV_LOOKUP_TIMEOUT_MS,
        "Minecraft SRV lookup timed out",
      )
    ).sort((a, b) => a.priority - b.priority);

    if (record) {
      return {
        address,
        connectHost: record.name,
        port: record.port,
      };
    }
  } catch {
    // Servers without SRV records use the default Java Edition port.
  }

  return {
    address,
    connectHost: host,
    port: DEFAULT_MINECRAFT_PORT,
  };
}

function requestStatus(target: ResolvedTarget): Promise<StatusResponse> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const chunks: Buffer[] = [];
    let settled = false;

    const closeWithError = (error: Error) => {
      if (settled) {
        return;
      }

      settled = true;
      socket.destroy();
      reject(error);
    };

    const closeWithStatus = (status: StatusResponse) => {
      if (settled) {
        return;
      }

      settled = true;
      socket.destroy();
      resolve(status);
    };

    socket.setTimeout(SOCKET_TIMEOUT_MS, () => {
      closeWithError(new Error("Minecraft server ping timed out"));
    });

    socket.once("error", closeWithError);

    socket.on("data", (chunk) => {
      chunks.push(chunk);

      const packet = readStatusPacket(Buffer.concat(chunks));
      if (!packet) {
        return;
      }

      closeWithStatus(packet);
    });

    socket.connect(target.port, target.connectHost, () => {
      socket.write(
        Buffer.concat([createHandshakePacket(target), createStatusRequestPacket()]),
      );
    });
  });
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise
      .then(resolve)
      .catch(reject)
      .finally(() => clearTimeout(timer));
  });
}

function createHandshakePacket(target: ResolvedTarget): Buffer {
  const port = Buffer.alloc(2);
  port.writeUInt16BE(target.port);

  return createPacket(
    0,
    Buffer.concat([
      writeVarInt(STATUS_PROTOCOL_VERSION),
      writeString(target.address),
      port,
      writeVarInt(1),
    ]),
  );
}

function createStatusRequestPacket(): Buffer {
  return createPacket(0, Buffer.alloc(0));
}

function createPacket(packetId: number, payload: Buffer): Buffer {
  const packetData = Buffer.concat([writeVarInt(packetId), payload]);
  return Buffer.concat([writeVarInt(packetData.length), packetData]);
}

function readStatusPacket(buffer: Buffer): StatusResponse | null {
  const packetLength = readVarInt(buffer, 0);
  if (!packetLength) {
    return null;
  }

  const packetStart = packetLength.bytesRead;
  const packetEnd = packetStart + packetLength.value;
  if (buffer.length < packetEnd) {
    return null;
  }

  const packetId = readVarInt(buffer, packetStart);
  if (!packetId || packetId.value !== 0) {
    throw new Error("Unexpected Minecraft status packet");
  }

  const jsonLength = readVarInt(buffer, packetStart + packetId.bytesRead);
  if (!jsonLength) {
    return null;
  }

  const jsonStart = packetStart + packetId.bytesRead + jsonLength.bytesRead;
  const jsonEnd = jsonStart + jsonLength.value;
  const json = buffer.subarray(jsonStart, jsonEnd).toString("utf8");

  return JSON.parse(json) as StatusResponse;
}

function writeString(value: string): Buffer {
  const content = Buffer.from(value, "utf8");
  return Buffer.concat([writeVarInt(content.length), content]);
}

function writeVarInt(value: number): Buffer {
  const bytes: number[] = [];
  let current = value;

  do {
    let byte = current & 0x7f;
    current >>>= 7;

    if (current !== 0) {
      byte |= 0x80;
    }

    bytes.push(byte);
  } while (current !== 0);

  return Buffer.from(bytes);
}

function readVarInt(
  buffer: Buffer,
  offset: number,
): { value: number; bytesRead: number } | null {
  let value = 0;
  let bytesRead = 0;

  while (bytesRead < 5) {
    const byte = buffer[offset + bytesRead];
    if (byte === undefined) {
      return null;
    }

    value |= (byte & 0x7f) << (7 * bytesRead);
    bytesRead += 1;

    if ((byte & 0x80) !== 0x80) {
      return { value, bytesRead };
    }
  }

  throw new Error("VarInt is too large");
}

function flattenMotd(description: unknown): string | undefined {
  if (typeof description === "string") {
    return description;
  }

  if (!description || typeof description !== "object") {
    return undefined;
  }

  const record = description as { text?: unknown; extra?: unknown };
  const text = typeof record.text === "string" ? record.text : "";
  const extra = Array.isArray(record.extra)
    ? record.extra.map(flattenMotd).filter(Boolean).join("")
    : "";

  return `${text}${extra}` || undefined;
}
