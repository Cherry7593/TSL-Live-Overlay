import { ServerStatusCard } from "@/components/live-overlay/ServerStatusCard";
import { mockServerStatus } from "@/lib/mockOverlayData";

export default function LiveOverlayPage() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-transparent text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_8%,rgba(16,185,129,0.10),transparent_24%),linear-gradient(90deg,rgba(2,6,23,0.10),transparent_34%,transparent)]" />

      <div className="absolute left-9 top-9">
        <ServerStatusCard status={mockServerStatus} />
      </div>
    </main>
  );
}
