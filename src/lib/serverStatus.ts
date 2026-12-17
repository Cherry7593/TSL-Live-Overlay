/**
 * 浏览器可见的服务器状态。只保留画面需要的字段，
 * 服务器地址、版本、MOTD 和底层错误信息都不出服务端。
 */
export type PublicServerStatus =
  | {
      online: true;
      /** 服务器没报告时为 null，画面显示 --，不伪造 0。 */
      onlinePlayers: number | null;
      maxPlayers: number | null;
      checkedAt: string;
    }
  | {
      online: false;
      checkedAt: string;
    };
