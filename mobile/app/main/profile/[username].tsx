// app/main/profile/[username].tsx

import { useLocalSearchParams } from "expo-router";
import UserProfilePage from "@/components/UserProfilePage";

export default function ProfilePage() {
  const params = useLocalSearchParams<{
    username?: string | string[];
  }>();

  const username = Array.isArray(params.username)
    ? params.username[0]
    : params.username;

  return <UserProfilePage username={username} />;
}