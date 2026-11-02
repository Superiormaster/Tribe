import { useLocalSearchParams } from "expo-router";

import InviteMembers from "@/components/community/InviteMembers";

export default function InvitePage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const communityId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  if (!communityId) {
    return null;
  }

  return (
    <InviteMembers
      communityId={communityId}
    />
  );
}