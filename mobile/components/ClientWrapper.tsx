import React, { useEffect } from "react";
import {
  View,
} from "react-native";

import {
  useColorScheme,
} from "nativewind";

import { UserProvider } from "@/components/UserContext";

import NetworkBannerWrapper from "@/components/networkConnection/NetworkBannerWrapper";

import {
  NetworkProvider,
} from "@/components/networkConnection/NetworkContext";

import { CurrencyProvider } from "@/components/CurrencyProvider";

import GlobalSocketProvider from "@/components/GlobalSocketProvider";

import {
  NotificationProvider,
} from "@/components/NotificationContext";

import NotificationToast from "@/components/NotificationToast";

import ReferralCapture from "@/components/ReferralCapture";

function AppContent({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <View className="flex-1">
      {children}

      <NotificationToast />
    </View>
  );
}

export default function ClientWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    setColorScheme("system");
  }, [setColorScheme]);

  return (
    <View className="flex-1">

      <NetworkProvider>

        <CurrencyProvider>

          <UserProvider>

            <GlobalSocketProvider>

              <NotificationProvider>

                <ReferralCapture />

                <NetworkBannerWrapper />

                <AppContent>
                  {children}
                </AppContent>

              </NotificationProvider>

            </GlobalSocketProvider>

          </UserProvider>

        </CurrencyProvider>

      </NetworkProvider>

    </View>
  );
}