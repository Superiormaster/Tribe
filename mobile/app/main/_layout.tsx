import { useContext } from "react";
import { View } from "react-native";

import Navbar from "@/components/Navbar";
import TopNavWrapper from "@/components/TopNavWrapper";
import BottomWrapper from "@/components/BottomWrapper";
import ProtectedRoute from "@/components/ProtectedRoute";
import { NotificationProvider } from "@/components/NotificationContext";
import NotificationToast from "@/components/NotificationToast";
import { AccountSwitcherProvider } from "@/components/AccountSwitcherContext";
import { ShareProvider } from "@/components/share/ShareContext";
import {
  HomeFeedProvider,
} from "@/components/homePage/HomeFeedProvider";
import Providers from "@/components/providers";
import { PostUploadProvider } from "@/components/PostUploadProvider";
import { InviteProvider } from "@/components/invite/InviteContext";
import UploadCenter from "@/components/UploadCenter";
import { UserContext } from "@/components/UserContext";

function MainLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useContext(UserContext)!;

  return (
    <NotificationProvider>
      <PostUploadProvider ownerId={user.id}>
        <ShareProvider>
          <InviteProvider>
            <AccountSwitcherProvider>
              <Providers>
                <HomeFeedProvider>
                  <View className="relative flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
                    <TopNavWrapper />

                    <View className="relative z-10">
                      <View className="w-full max-w-6xl">
                        <View className="w-full max-w-2xl">
                          {children}

                          <NotificationToast />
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
    </NotificationProvider>
  );
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log("Parent render");

  return (
    <ProtectedRoute>
      <MainLayoutContent>
        {children}
      </MainLayoutContent>
    </ProtectedRoute>
  );
}