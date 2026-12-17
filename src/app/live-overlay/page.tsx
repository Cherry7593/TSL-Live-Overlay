import { StatusPanel } from "@/components/live-overlay/StatusPanel";

export default function LiveOverlayPage() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-transparent">
      <div className="absolute left-8 top-8">
        <StatusPanel />
      </div>
      {/* MiSans 授权协议要求网页嵌入时注明使用了 MiSans 字体；不在直播画面上显示。 */}
      <p className="sr-only">字体使用 MiSans</p>
    </main>
  );
}
