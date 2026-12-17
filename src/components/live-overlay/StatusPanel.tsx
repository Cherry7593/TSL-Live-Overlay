"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import {
  NOTICE_INTERVAL_MS,
  useBeijingClock,
  useRotatingNotices,
  useServerStatus,
  type ServerView,
} from "./useOverlayData";

/**
 * 左上角直播 HUD。基准画布 1920×1080，按 0.67 倍缩到 720p 时
 * 最小字号仍约 10px，关键数字约 27px。
 */
export function StatusPanel() {
  const server = useServerStatus();
  const time = useBeijingClock();
  const notice = useRotatingNotices();

  return (
    <section
      aria-label="TSL 服务器直播信息"
      className="hud-panel relative w-[440px] overflow-hidden rounded-lg bg-surface-raised text-ink"
    >
      <header className="relative flex items-center gap-3.5 bg-charcoal py-3.5 pl-5 pr-4 text-inverted">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-apricot" />
        <div className="size-[52px] shrink-0 overflow-hidden rounded ring-1 ring-inverted/15">
          <Image
            src="/tsl-logo.jpg"
            alt="TSL 服务器标识"
            width={52}
            height={52}
            loading="eager"
            className="size-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[26px] font-bold leading-none">TSL SERVER</h1>
            <StatusChip view={server} />
          </div>
          <p className="mt-2 truncate text-base font-medium leading-none text-inverted-muted">
            永久周目 · 可以玩一辈子的MC服务器
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 divide-x divide-hairline">
        <Metric label="在线人数">
          <PlayerCount view={server} />
        </Metric>
        <Metric label="北京时间">
          <span className={time ? undefined : "text-muted"}>{time ?? "--:--:--"}</span>
        </Metric>
      </div>

      {notice.notices.length > 0 && (
        <div className="relative border-t border-hairline px-5 pb-4 pt-3.5">
          <div className="flex items-center justify-between">
            <SectionLabel>公告</SectionLabel>
            {notice.notices.length > 1 && (
              <span className="text-[15px] font-medium leading-none tabular-nums text-muted">
                {notice.index + 1}/{notice.notices.length}
              </span>
            )}
          </div>
          <p
            key={notice.index}
            className={`notice-text mt-2.5 line-clamp-2 text-[19px] font-medium leading-[1.45] text-ink-default ${notice.leaving ? "notice-leave" : ""}`}
          >
            {notice.notices[notice.index]}
          </p>
          {notice.notices.length > 1 && (
            <span
              key={`progress-${notice.index}`}
              aria-hidden
              className="notice-progress absolute bottom-0 left-0 h-0.5 w-full bg-apricot"
              style={{ animationDuration: `${NOTICE_INTERVAL_MS}ms` }}
            />
          )}
        </div>
      )}

      <span
        aria-hidden
        className="absolute bottom-2 right-2 size-2.5 border-b border-r border-ink/30"
      />
    </section>
  );
}

const STATUS_CHIP = {
  online: { label: "在线", dot: "bg-sage", text: "text-sage" },
  connecting: { label: "连接中", dot: "bg-apricot status-blink", text: "text-inverted" },
  offline: { label: "离线", dot: "bg-inverted/45", text: "text-inverted-muted" },
} as const;

function StatusChip({ view }: { view: ServerView }) {
  const chip = STATUS_CHIP[view.state];

  return (
    <span
      role="status"
      className={`flex shrink-0 items-center gap-1.5 rounded-[3px] bg-inverted/10 px-2 py-1 text-[15px] font-medium leading-none ${chip.text}`}
    >
      <span className="relative flex size-2">
        {view.state === "online" && (
          <span aria-hidden className="status-ping absolute inset-0 rounded-full bg-sage" />
        )}
        <span className={`relative size-2 rounded-full ${chip.dot}`} />
      </span>
      {chip.label}
    </span>
  );
}

function PlayerCount({ view }: { view: ServerView }) {
  if (view.state !== "online") {
    return (
      <>
        <span className="text-muted">--</span>
        <Divider>--</Divider>
      </>
    );
  }

  return (
    <>
      <span className={view.onlinePlayers === null ? "text-muted" : undefined}>
        {view.onlinePlayers ?? "--"}
      </span>
      <Divider>{view.maxPlayers ?? "--"}</Divider>
    </>
  );
}

function Divider({ children }: { children: ReactNode }) {
  return <span className="text-xl font-medium text-muted">/ {children}</span>;
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 px-5 pb-4 pt-3.5">
      <SectionLabel>{label}</SectionLabel>
      <p className="mt-2.5 flex items-baseline gap-1.5 whitespace-nowrap text-[40px] font-bold leading-none tabular-nums">
        {children}
      </p>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-[15px] font-medium leading-none text-muted">
      <span aria-hidden className="font-bold text-apricot-strong">
        {"//"}
      </span>
      {children}
    </p>
  );
}
