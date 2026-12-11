import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaInstall() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent || dismissed) return null;

  const install = async () => {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setPromptEvent(null);
  };

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-line bg-white p-3 shadow-lg md:bottom-5 md:left-auto md:right-5">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ocean-700 text-white">
          <Download size={20} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ocean-900">Install Messia Sea Food</p>
          <p className="text-xs text-mute">Add the shop to your home screen.</p>
        </div>
        <button type="button" onClick={() => setDismissed(true)} className="p-1 text-mute" aria-label="Dismiss install prompt">
          <X size={18} aria-hidden />
        </button>
        <button type="button" onClick={() => void install()} className="rounded-full bg-ocean-700 px-4 py-2 text-sm font-bold text-white">
          Install
        </button>
      </div>
    </div>
  );
}
