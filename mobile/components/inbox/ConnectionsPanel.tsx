import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";

import { normalizeImageUri } from "@/utils/normalizeImageUri";
import AppLink from "@/components/AppLink";
import type { ConnectedUser } from "@/hooks/inbox/useConnectedUsers";
import type { JoinedCommunity } from "@/hooks/communityInbox/useJoinedCommunities";

type Props = {
  open: boolean;

  users: ConnectedUser[];
  communities: JoinedCommunity[];

  loadingUsers: boolean;
  loadingCommunities: boolean;

  connectionsRef?: React.RefObject<ScrollView | null>;
  communitiesRef?: React.RefObject<ScrollView | null>;
  
  onConnectionsScroll: (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => void;

  onCommunitiesScroll: (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => void;

  onClose: () => void;

  onOpenChat: (userId: number) => void;
  onOpenCommunity: (communityId: number) => void;
};

export default function ConnectionsPanel({
  open,
  users,
  communities,
  loadingUsers = false,
  loadingCommunities = false,
  connectionsRef,
  communitiesRef,
  onConnectionsScroll,
  onCommunitiesScroll,
  onClose,
  onOpenChat,
  onOpenCommunity,
}: Props) {
  const slideX = useRef(new Animated.Value(320)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open) {
      Animated.parallel([
        Animated.spring(slideX, {
          toValue: 0,
          stiffness: 320,
          damping: 30,
          mass: 1,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideX, {
          toValue: 320,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [open, slideX, backdropOpacity]);

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row">
        {/* BACKDROP */}
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={{
            opacity: backdropOpacity,
          }}
        >
          <Pressable
            className="flex-1"
            onPress={onClose}
          />
        </Animated.View>

        {/* PANEL */}
        <Animated.View
          className="ml-auto h-full w-[85%] max-w-[320px] bg-white p-4 dark:bg-gray-900"
          style={{
            transform: [{ translateX: slideX }],
          }}
        >
          {/* HEADER */}
          <View className="mb-4 mt-8 flex-row items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
            <Text className="text-lg font-semibold text-gray-700 dark:text-gray-200">
              Discover More
            </Text>

            <Pressable
              onPress={onClose}
              className="h-9 w-9 items-center justify-center"
              hitSlop={8}
            >
              <Text className="text-xl text-gray-700 dark:text-gray-200">
                ✕
              </Text>
            </Pressable>
          </View>

          {/* CONNECTED USERS */}
          <View className="min-h-0 flex-1">
            <Text className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-200">
              Connected Users
            </Text>

            <ScrollView
              ref={connectionsRef}
              className="flex-1"
              showsVerticalScrollIndicator={false}
              onScroll={onConnectionsScroll}
              scrollEventThrottle={100}
              nestedScrollEnabled
            >
              {users.length === 0 && !loadingUsers && (
                <View className="py-12">
                  <Text className="text-center text-gray-500">
                    No connections yet
                  </Text>
                </View>
              )}

              {users.map((user) => {
                const avatarUri = normalizeImageUri(user.avatar);

                return (
                  <Pressable
                    key={user.id}
                    onPress={() => onOpenChat(user.id)}
                    className="flex-row items-center gap-3 rounded-lg p-3 active:bg-gray-100 dark:active:bg-gray-800"
                  >
                    {avatarUri ? (
                      <Image
                        source={{ uri: avatarUri }}
                        accessibilityLabel={user.username}
                        resizeMode="cover"
                        className="h-11 w-11 rounded-full"
                      />
                    ) : (
                      <View className="h-11 w-11 items-center justify-center rounded-full bg-gray-400">
                        <Text className="font-bold text-white">
                          {user.username
                            .slice(0, 2)
                            .toUpperCase()}
                        </Text>
                      </View>
                    )}
  
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="flex-1 text-gray-700 dark:text-gray-200"
                    >
                      {user.username}
                    </Text>
                  </Pressable>
                )
              })}

              {loadingUsers && (
                <View className="py-4">
                  <Text className="text-center text-gray-500">
                    Loading...
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* USERS FOOTER */}
            <View className="border-t border-gray-200 pt-4 dark:border-gray-800">
              <AppLink
                href="/main/discover"
                className="w-full rounded-lg bg-indigo-600 py-3"
              >
                <Text className="text-center font-medium text-white">
                  Find More People
                </Text>
              </AppLink>
            </View>
          </View>

          {/* COMMUNITIES */}
          <View className="min-h-0 flex-1 border-t border-gray-200 dark:border-gray-800">
            <Text className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-200">
              Joined Communities
            </Text>

            <ScrollView
              ref={communitiesRef}
              className="flex-1"
              showsVerticalScrollIndicator={false}
              onScroll={onCommunitiesScroll}
              scrollEventThrottle={100}
              nestedScrollEnabled
            >
              {communities.length === 0 &&
                !loadingCommunities && (
                  <View className="py-12">
                    <Text className="text-center text-gray-500">
                      No communities yet
                    </Text>
                  </View>
                )}

              {communities.map((community) => {
                const coverUri = normalizeImageUri(community.cover_image);
              
                return (
                  <Pressable
                    key={community.id}
                    onPress={() => onOpenCommunity(community.id)}
                    className="flex-row items-center gap-3 p-3 active:bg-gray-100 dark:active:bg-gray-800"
                  >
                    {coverUri ? (
                      <Image
                        source={{ uri: coverUri }}
                        accessibilityLabel={community.name}
                        resizeMode="cover"
                        className="h-11 w-11 rounded-full"
                      />
                    ) : (
                      <View className="h-11 w-11 items-center justify-center rounded-full bg-gray-400">
                        <Text className="font-bold text-white">
                          {community.name.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}
              
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="flex-1 text-gray-700 dark:text-gray-200"
                    >
                      {community.name}
                    </Text>
                  </Pressable>
                );
              })}

              {loadingCommunities && (
                <View className="py-4">
                  <Text className="text-center text-gray-500">
                    Loading...
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* COMMUNITIES FOOTER */}
            <View className="border-t border-gray-200 pt-4 dark:border-gray-800">
              <AppLink
                href="/main/tribe"
                className="w-full rounded-lg bg-indigo-600 py-3"
              >
                <Text className="text-center font-medium text-white">
                  Discover More Communities
                </Text>
              </AppLink>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}