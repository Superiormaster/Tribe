import { useCallback } from "react";
import { Share } from "react-native";

import { apiRequest } from "@/utils/api";
import { buildReferralUrl } from "@/lib/referrals";

type ReferralCodeResponse = {
  code: string;
};

export function useInvite() {
  const getInviteUrl = useCallback(async (): Promise<string> => {
    const response = (await apiRequest(
      "api/referrals/code/",
      {
        method: "GET",
      }
    )) as ReferralCodeResponse;

    if (!response?.code) {
      throw new Error(
        "Your invitation code could not be retrieved."
      );
    }

    return buildReferralUrl(response.code);
  }, []);

  const inviteFriends = useCallback(
    async (inviteUrl?: string): Promise<boolean> => {
      try {
        const url = inviteUrl || await getInviteUrl();

        if (!url) {
          throw new Error(
            "Your invitation link is unavailable."
          );
        }

        const text = `🚀 Tribe Is Finally Here!

Find your tribe, join communities, chat, watch reels and make new friends.

Join Tribe using my invitation link:
${url}`;

        const result = await Share.share(
          {
            title: "Invite Friends to Tribe",
            message: text,
          },
          {
            dialogTitle: "Invite Friends to Tribe",
          }
        );

        return result.action === Share.sharedAction;
      } catch (error) {
        console.error(
          "Unable to share invitation:",
          error
        );

        return false;
      }
    },
    [getInviteUrl]
  );

  return {
    inviteFriends,
    getInviteUrl,
  };
}