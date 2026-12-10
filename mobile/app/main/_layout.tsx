import React, { useContext } from "react";
import {
  ActivityIndicator,
  View,
} from "react-native";
import { Slot } from "expo-router";

import TopNavWrapper from "@/components/TopNavWrapper";
import BottomWrapper from "@/components/BottomWrapper";
import ProtectedRoute from "@/components/ProtectedRoute";

import { AccountSwitcherProvider } from "@/components/AccountSwitcherContext";
import { ShareProvider } from "@/components/share/ShareContext";
import { HomeFeedProvider } from "@/components/homePage/HomeFeedProvider";
import Providers from "@/components/providers";
import { PostUploadProvider } from "@/components/PostUploadProvider";
import { InviteProvider } from "@/components/invite/InviteContext";
import UploadCenter from "@/components/UploadCenter";
import { UserContext } from "@/components/UserContext";

function MainLayoutContent() {
  const context = useContext(UserContext);
  const user = context?.user;

  console.log("MAIN LAYOUT USER:", user?.id);

  if (!user?.id) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <PostUploadProvider ownerId={user.id}>
      <ShareProvider>
        <InviteProvider>
          <AccountSwitcherProvider>
            <Providers>
              <HomeFeedProvider>
                <View className="relative flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
                  <TopNavWrapper />

                  {/* GLOBAL SCREEN SPACING */}
                  <View className="relative z-10 flex-1 mt-28 mb-3">
                    <View className="w-full max-w-6xl flex-1">
                      <View className="w-full max-w-2xl flex-1">
                        <Slot />
                      </View>
                    </View>
                  </View>

                  <BottomWrapper />
                </View>
              </HomeFeedProvider>
            </Providers>
          </AccountSwitcherProvider>
        </InviteProvider>
      </ShareProvider>

      <UploadCenter />
    </PostUploadProvider>
  );
}

export default function MainLayout() {
  return (
    <ProtectedRoute>
      <MainLayoutContent />
    </ProtectedRoute>
  );
}