import React from "react";

import {
Image,
ScrollView,
Text,
View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { formatCount } from "@/utils/formatCount";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

type Props = {
communities: any[];
};

export default function ExploreCommunities({
communities,
}: Props) {
if (!communities || communities.length === 0) {
return null;
}

return (
<View className="w-full mb-5">

  {/* Header */}
  <View className="flex-row items-center justify-between pl-3 pr-5 mb-3">

    <Text className="text-gray-700 dark:text-gray-200 text-lg font-bold">
      Explore Communities
    </Text>

    <AppLink
      href="/main/tribe"
      className="py-1"
    >
      <Text className="text-indigo-600 text-sm font-medium">
        See all
      </Text>
    </AppLink>

  </View>

  {/* Horizontal communities list */}
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={{
      paddingHorizontal: 4,
      gap: 12,
    }}
  >

    {communities.map((community) => {
      const coverImageUri = normalizeImageUri(
        community?.cover_image_url
      );
    
      return (

        <AppLink
          key={community.id}
          href={`/main/community/${community.id}`}
          className="w-28 rounded-xl bg-white dark:bg-gray-800 shadow p-2 items-center"
        >
  
          {/* Community cover */}
          {coverImageUri ? (
            <Image
              source={{ uri: coverImageUri }}
              className="w-20 h-20 rounded-xl"
              resizeMode="cover"
            />
          ) : (
            <View className="w-20 h-20 rounded-xl bg-gray-200 dark:bg-gray-700 items-center justify-center">
              <Text className="text-gray-500 text-xs">Community</Text>
            </View>
          )}
  
          {/* Community name */}
          <Text
            numberOfLines={1}
            className="mt-2 w-full text-center text-gray-600 dark:text-gray-300 font-medium"
          >
            {community.name}
          </Text>
  
          {/* Members count */}
          <Text
            numberOfLines={1}
            className="w-full text-center text-xs text-gray-500"
          >
            {formatCount(community.members_count)} members
          </Text>
  
        </AppLink>
      );
    })}

  </ScrollView>

</View>

);
}