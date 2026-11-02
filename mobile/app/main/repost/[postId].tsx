import { useState, useEffect } from "react";
import { Alert, ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";
import PostCard from "@/components/PostCard";
import Skeleton from "@/components/Skeleton";
import { insertFeedPost } from "@/lib/feedDb";

export default function RepostPage() {
  const params = useLocalSearchParams<{
    postId?: string | string[];
  }>();

  const postId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;

  const { push } = useNavigation();

  const [post, setPost] = useState<any>(null);
  const [text, setText] = useState("");
  const [reposting, setReposting] = useState(false);

  useEffect(() => {
    if (!postId) return;

    const fetchPost = async () => {
      try {
        const res = await apiRequest(`api/post/${postId}/`);
        setPost(res);
      } catch (error) {
        console.error("Failed to fetch post:", error);
      }
    };

    fetchPost();
  }, [postId]);

  const handleRepost = async () => {
    if (!postId || reposting) return;

    try {
      setReposting(true);

      const repost = await apiRequest(
        `api/post/${postId}/repost/`,
        {
          method: "POST",
          data: {
            type: "quote",
            quote_text: text,
          },
        }
      );

      const repostPost = {
        ...repost,
        reactKey: `repost-${repost.id}`,
        feed_type: "repost",
      };

      await insertFeedPost(
        "all",
        null,
        repostPost
      );

      Alert.alert("Success", "Reposted!");

      push("/main/home");
    } catch (error) {
      console.error("Failed to repost:", error);
      Alert.alert("Error", "Failed to repost");
    } finally {
      setReposting(false);
    }
  };

  if (!postId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Text className="text-gray-600 dark:text-gray-300">
          Invalid post.
        </Text>
      </View>
    );
  }

  if (!post) {
    return <Skeleton />;
  }

  return (
    <View className="flex-1 bg-gray-50 pt-4 dark:bg-gray-950">
      <View className="space-y-4">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write something..."
          placeholderTextColor="#9ca3af"
          multiline
          textAlignVertical="top"
          className="mx-2 min-h-[120px] rounded-md border border-gray-300 bg-gray-300 p-3 text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        />

        <PostCard
          post={post}
          hideStarButton={true}
          showJoinButton={false}
          canRepost={false}
        />

        <Pressable
          onPress={handleRepost}
          disabled={reposting}
          className="mx-2 rounded-md bg-indigo-600 px-4 py-3 active:opacity-80"
        >
          {reposting ? (
            <View className="flex-row items-center justify-center">
              <ActivityIndicator size="small" color="#ffffff" />
              <Text className="ml-2 font-semibold text-white">
                Reposting...
              </Text>
            </View>
          ) : (
            <Text className="text-center font-semibold text-white">
              Repost
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}