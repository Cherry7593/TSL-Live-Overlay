"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ServerStatus } from "@/lib/mockOverlayData";

type ServerStatusCardProps = {
  status: ServerStatus;
};

export function ServerStatusCard({ status: initialStatus }: ServerStatusCardProps) {
  const [status, setStatus] = useState(initialStatus);
  const [beijingTime, setBeijingTime] = useState(() => formatBeijingTime());
  const [notices, setNotices] = useState<string[]>([]);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const updateStatus = async () => {
      try {
        const response = await fetch("/api/server-status", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch server status");
        }

        const nextStatus = (await response.json()) as ServerStatus;
        setStatus(nextStatus);
      } catch {
        setStatus((current) => ({
          ...current,
          online: false,
        }));
      }
    };

    updateStatus();
    const timer = window.setInterval(updateStatus, 15000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBeijingTime(formatBeijingTime());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadNotices = async () => {
      try {
        const response = await fetch("/notices.txt", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load notices");
        }

        const text = await response.text();
        const nextNotices = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

        setNotices(nextNotices);
        setTipIndex(0);
      } catch {
        setNotices([]);
      }
    };

    loadNotices();
  }, []);

  useEffect(() => {
    if (notices.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % notices.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [notices.length]);

  return (
    <section
      className="w-[380px] overflow-hidden rounded-[22px] text-white backdrop-blur-2xl"
      style={{
        background: "rgba(5, 11, 9, 0.91)",
        border: "1px solid rgba(74, 222, 128, 0.18)",
        boxShadow:
          "0 0 0 1px rgba(0,0,0,0.85), 0 4px 6px rgba(0,0,0,0.55), 0 16px 48px rgba(0,0,0,0.82), 0 32px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.045)",
      }}
    >
      {/* Header */}
      <div
        className="px-5 pb-4 pt-4"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.065)" }}
      >
        <div className="flex items-center gap-3.5">
          <div
            className="size-12 shrink-0 overflow-hidden rounded-xl"
            style={{
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 2px 10px rgba(0,0,0,0.65)",
            }}
          >
            <Image
              src="/tsl-logo.jpg"
              alt="TSL服务器 Logo"
              width={48}
              height={48}
              className="h-full w-full object-cover"
              priority
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1
                className="text-[22px] font-semibold tracking-[0.09em]"
                style={{
                  textShadow:
                    "0 1px 0 rgba(0,0,0,1), 0 0 18px rgba(74,222,128,0.22)",
                }}
              >
                TSL SERVER
              </h1>
              <div
                className="flex items-center gap-1.5 rounded-full px-2 py-0.5"
                style={{
                  background: "rgba(74,222,128,0.10)",
                  border: "1px solid rgba(74,222,128,0.22)",
                }}
              >
                <span
                  className="size-1.5 rounded-full bg-emerald-400 animate-live-pulse"
                />
                <span
                  className="text-[9px] tracking-[0.22em] text-emerald-300"
                  style={{ textShadow: "0 0 6px rgba(74,222,128,0.5)" }}
                >
                  LIVE
                </span>
              </div>
            </div>
            <p
              className="mt-0.5 text-[11px] tracking-[0.14em]"
              style={{
                color: "rgba(203,213,225,0.58)",
                textShadow: "0 1px 3px rgba(0,0,0,0.95)",
              }}
            >
              可以玩一辈子的MC服务器
            </p>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2.5 px-4 py-3.5">
        <StatusMetric
          label="实时在线人数"
          value={
            status.maxPlayers > 0
              ? `${status.onlinePlayers}/${status.maxPlayers}`
              : "连接中"
          }
        />
        <StatusMetric label="当前时间" value={beijingTime} />
      </div>

      {/* Notice */}
      <div className="px-4 pb-4">
        <div
          className="rounded-xl px-4 py-3"
          style={{
            background: "rgba(255,255,255,0.045)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <p
            className="text-[9px] uppercase tracking-[0.28em]"
            style={{
              color: "rgba(110,231,183,0.62)",
              textShadow: "0 1px 3px rgba(0,0,0,0.9)",
            }}
          >
            Notice
          </p>
          <p
            key={tipIndex}
            className="animate-overlay-fade mt-1.5 text-sm leading-relaxed"
            style={{
              color: "rgba(241,245,249,0.90)",
              textShadow: "0 1px 4px rgba(0,0,0,0.95)",
            }}
          >
            {notices[tipIndex] || " "}
          </p>
        </div>
      </div>
    </section>
  );
}

function StatusMetric({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-xl px-4 py-3"
      style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <p
        className="text-[9px] tracking-[0.22em]"
        style={{
          color: "rgba(148,163,184,0.68)",
          textShadow: "0 1px 3px rgba(0,0,0,0.95)",
        }}
      >
        {label}
      </p>
      <p
        className="mt-1.5 text-xl font-semibold tabular-nums text-white"
        style={{ textShadow: "0 1px 5px rgba(0,0,0,1)" }}
      >
        {value}
      </p>
    </div>
  );
}

function formatBeijingTime() {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}
