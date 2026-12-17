"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { PublicServerStatus } from "@/lib/serverStatus";

const STATUS_POLL_MS = 15_000;
/** 接口内部 SRV 1.2s + 套接字 5s，留足余量但必须短于轮询间隔。 */
const STATUS_TIMEOUT_MS = 10_000;
export const NOTICE_INTERVAL_MS = 6_000;
/** 与 globals.css 中 .notice-leave 的过渡时长保持一致。 */
const NOTICE_LEAVE_MS = 200;

export type ServerView =
  | { state: "connecting" }
  | { state: "offline" }
  | { state: "online"; onlinePlayers: number | null; maxPlayers: number | null };

/**
 * 每 15 秒拉一次状态：按本轮发起时间排下一轮，请求不重叠；
 * 单次请求超过 10 秒即中止并算作「连接中」，挂起的请求不会让画面停在旧数据上。
 */
export function useServerStatus(): ServerView {
  const [view, setView] = useState<ServerView>({ state: "connecting" });

  useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;
    let inflight: AbortController | undefined;

    const poll = async () => {
      const startedAt = Date.now();
      const controller = new AbortController();
      inflight = controller;
      const timeout = window.setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);
      let next: ServerView;
      try {
        const response = await fetch("/api/server-status", {
          cache: "no-store",
          signal: controller.signal,
        });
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
      } finally {
        window.clearTimeout(timeout);
      }

      if (cancelled) return;
      setView(next);
      timer = window.setTimeout(poll, Math.max(0, STATUS_POLL_MS - (Date.now() - startedAt)));
    };

    void poll();
    return () => {
      cancelled = true;
      inflight?.abort();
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
