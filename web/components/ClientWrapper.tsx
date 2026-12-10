"use client";

import { ThemeProvider } from "next-themes";
import { UserProvider } from "@/components/UserContext";
import RouteLoader from "@/components/RouteLoader";
import NProgressInit from "@/components/NProgressInit";
import NetworkBannerWrapper from "@/components/networkConnection/NetworkBannerWrapper";

import {
  NetworkProvider,
} from "@/components/networkConnection/NetworkContext";

import GlobalSocketProvider from "@/components/GlobalSocketProvider";
import { CurrencyProvider } from "@/components/CurrencyProvider";

import ReferralCapture from "@/components/ReferralCapture";

import { useEffect } from "react";

import {
  NotificationProvider,
} from "@/components/NotificationContext";

import NotificationToast from "@/components/NotificationToast";

function AppContent({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handler = (event: ErrorEvent) => {
      if (
        event?.message?.includes?.(
          "media resource was aborted"
        )
      ) {
        event.preventDefault();
      }
    };
    
    window.addEventListener("error", handler);
    
    return () => {
      window.removeEventListener("error", handler);
    };
  
  }, []);
  
  return (
    <>
      <main className="flex-1">
        {children}
      </main>
    
      <NotificationToast />
    </>
  
  );
}

export default function ClientWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
    <ReferralCapture />
    <NProgressInit />
    <RouteLoader />
    
      <ThemeProvider attribute="class">
        <NetworkProvider>
    
          <NetworkBannerWrapper />
    
          <CurrencyProvider>
    
            <UserProvider>
    
              <GlobalSocketProvider>
    
                <NotificationProvider>
    
                  <AppContent>
                    {children}
                  </AppContent>
    
                </NotificationProvider>
    
              </GlobalSocketProvider>
    
            </UserProvider>
    
          </CurrencyProvider>
    
        </NetworkProvider>
      </ThemeProvider>
    </>
  );
}