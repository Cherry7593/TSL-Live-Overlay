"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { PublicServerStatus } from "@/lib/serverStatus";

const STATUS_POLL_MS = 15_000;
export const NOTICE_INTERVAL_MS = 6_000;
/** 与 globals.css 中 .notice-leave 的过渡时长保持一致。 */
const NOTICE_LEAVE_MS = 200;

export type ServerView =
  | { state: "connecting" }
  | { state: "offline" }
  | { state: "online"; onlinePlayers: number; maxPlayers: number };

/** 每 15 秒拉一次状态；上一次请求结束后才排下一次，避免慢响应叠加。 */
export function useServerStatus(): ServerView {
  const [view, setView] = useState<ServerView>({ state: "connecting" });

  useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;

    const poll = async () => {
      let next: ServerView;
      try {
        const response = await fetch("/api/server-status", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const status = (await response.json()) as PublicServerStatus;
        next = status.online
          ? {
              state: "online",
              onlinePlayers: status.onlinePlayers,
              maxPlayers: status.maxPlayers,
            }
          : { state: "offline" };
      } catch {
        // 叠加层自己的接口没响应，说明不了服务器离线，只能算「连接中」。
        next = { state: "connecting" };
      }

      if (cancelled) return;
      setView(next);
      timer = window.setTimeout(poll, STATUS_POLL_MS);
    };

    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return view;
}

const clockFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function subscribeClock(onTick: () => void) {
  let timer: number;
  const schedule = () => {
    // 对齐到整秒，避免显示比真实时间慢半拍。
    timer = window.setTimeout(() => {
      onTick();
      schedule();
    }, 1000 - (Date.now() % 1000) + 5);
  };
  schedule();
  return () => window.clearTimeout(timer);
}

/** 北京时间 HH:MM:SS；服务端渲染与水合阶段返回 null，避免时间不一致。 */
export function useBeijingClock(): string | null {
  return useSyncExternalStore(
    subscribeClock,
    () => clockFormatter.format(Date.now()),
    () => null,
  );
}

export type NoticeView = {
  notices: string[];
  index: number;
  leaving: boolean;
};

/** 读取 public/notices.txt，按行轮换：先淡出旧公告，再挂上新公告。 */
export function useRotatingNotices(): NoticeView {
  const [notices, setNotices] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch("/notices.txt", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (cancelled) return;
        setNotices(
          text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean),
        );
        setIndex(0);
      })
      .catch(() => {
        if (!cancelled) setNotices([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const count = notices.length;

  useEffect(() => {
    if (count <= 1) return;

    let swapTimer: number | undefined;
    const rotateTimer = window.setInterval(() => {
      setLeaving(true);
      swapTimer = window.setTimeout(() => {
        setIndex((current) => (current + 1) % count);
        setLeaving(false);
      }, NOTICE_LEAVE_MS);
    }, NOTICE_INTERVAL_MS);

    return () => {
      window.clearInterval(rotateTimer);
      window.clearTimeout(swapTimer);
    };
  }, [count]);

  return { notices, index, leaving };
}
