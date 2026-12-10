import React, {
  useEffect,
  useState,
} from "react";
import {
  DeviceEventEmitter,
} from "react-native";
import { usePathname } from "expo-router";

import BottomNav from "@/components/BottomNav";

export default function BottomNavWrapper() {
  const pathname = usePathname();

  const [mediaViewerOpen, setMediaViewerOpen] =
    useState(false);

  useEffect(() => {
    const subscription =
      DeviceEventEmitter.addListener(
        "media-viewer-change",
        (event: { open?: boolean }) => {
          setMediaViewerOpen(Boolean(event?.open));
        }
      );

    return () => {
      subscription.remove();
    };
  }, []);

  const hideBottomNav =
    /^\/main\/home\/\d+/.test(pathname) ||
    /^\/main\/reposts\/\d+/.test(pathname) ||
    /^\/main\/share\/\d+/.test(pathname) ||
    /^\/main\/messages\/chat\/\d+/.test(pathname) ||
    /^\/main\/reels\/\d+/.test(pathname) ||
    /^\/main\/reels/.test(pathname) ||
    /^\/main\/coins/.test(pathname) ||
    /^\/main\/referrals/.test(pathname) ||
    /^\/main\/monetization/.test(pathname) ||
    /^\/main\/dashboard/.test(pathname) ||
    /^\/main\/community\/\d+\/chat/.test(pathname) ||
    /^\/main\/community\/\d+\/info/.test(pathname) ||
    mediaViewerOpen;

  if (hideBottomNav) {
    return null;
  }

  return <BottomNav />;
}