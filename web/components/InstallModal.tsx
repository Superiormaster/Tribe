"use client";

import { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

export default function InstallModal({
  open,
  onClose,
}: Props) {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstall
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstall
      );
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;

    try {
      setIsInstalling(true);

      await installPrompt.prompt();

      const choice = await installPrompt.userChoice;

      if (choice.outcome === "accepted") {
        onClose();
      }

      setInstallPrompt(null);
    } catch (error) {
      console.error("Installation error:", error);
    } finally {
      setIsInstalling(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 flex items-end justify-center">

      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 p-6">

        <div className="mx-auto mb-5 h-1.5 w-14 rounded-full bg-gray-300" />

        <h2 className="text-xl font-bold">
          Install Tribe
        </h2>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Get the Tribe app on your device for a better
          experience. Stay connected with your communities
          wherever you go.
        </p>

        {/* Android Installation */}

        <div className="mt-6 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/40 p-4">

          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 dark:text-white">
              Android
            </h3>

            <span className="text-xs font-semibold rounded-full bg-green-100 text-green-700 px-3 py-1">
              Available
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Install Tribe directly on your Android device.
          </p>

          {installPrompt ? (
            <button
              onClick={handleInstall}
              disabled={isInstalling}
              className="mt-4 w-full rounded-xl bg-indigo-600 py-3 text-white font-semibold disabled:opacity-60"
            >
              {isInstalling ? "Installing..." : "Install Tribe"}
            </button>
          ) : (
            <div className="mt-4 space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <p>To install manually:</p>
              <p>1. Open your browser menu (⋮).</p>
              <p>2. Select <b>Install app</b> or <b>Add to Home screen</b>.</p>
              <p>3. Confirm the installation.</p>
            </div>
          )}

          <div className="mt-4 border-t border-indigo-200 dark:border-indigo-900 pt-3">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Google Play Store version
            </p>

            <button
              disabled
              className="mt-2 w-full rounded-xl bg-gray-200 dark:bg-gray-800 py-3 text-gray-500 dark:text-gray-400 font-semibold cursor-not-allowed"
            >
              Google Play — Coming soon
            </button>
          </div>
        </div>

        {/* Other Devices */}

        <div className="mt-4 rounded-xl bg-gray-100 dark:bg-gray-800 p-4">
          <p className="font-semibold">
            iPhone (Safari)
          </p>

          <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
            Tap Share → Add to Home Screen.
          </p>
        </div>

        <div className="mt-4 rounded-xl bg-gray-100 dark:bg-gray-800 p-4">
          <p className="font-semibold">
            Samsung Internet
          </p>

          <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
            Menu → Add page to → Home screen.
          </p>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-indigo-600 py-3 text-white font-semibold"
        >
          Got it
        </button>

      </div>
    </div>
  );
}