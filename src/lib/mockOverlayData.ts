export type ServerStatus = {
  address: string;
  online: boolean;
  onlinePlayers: number;
  maxPlayers: number;
};

export const mockServerStatus: ServerStatus = {
  address: "mc.example.com",
  online: false,
  onlinePlayers: 0,
  maxPlayers: 0,
};
