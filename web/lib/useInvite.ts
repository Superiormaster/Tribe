"use client";

import { useCallback } from "react";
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

  const inviteFriends = useCallback(async () => {
    try {
      const url = await getInviteUrl();

      let file: File | undefined;

      try {
        const response = await fetch(
          "https://tribe-app.app/advert_PWAFacebook.png"
        );

        if (response.ok) {
          const blob = await response.blob();

          file = new File(
            [blob],
            "advert_PWAFacebook.png",
            {
              type: "image/png",
            }
          );
        }
      } catch {
        console.log(
          "Couldn't load the invitation image. Sharing without it."
        );
      }

      const text = `🚀 Tribe Is Finally Here!

Find your tribe, join communities, chat, watch reels and make new friends.

Join Tribe using my invitation link:
${url}`;

      const shareData: ShareData = {
        title: "Tribe",
        text,
        url,
      };

      if (file) {
        shareData.files = [file];
      }

      if (typeof navigator.share !== "function") {
        await navigator.clipboard.writeText(url);
        return true;
      }

      if (
        file &&
        navigator.canShare?.({
          files: [file],
        })
      ) {
        await navigator.share(shareData);
      } else {
        await navigator.share({
          title: shareData.title,
          text,
          url,
        });
      }

      return true;
    } catch (error) {
      console.error("Unable to share invitation:", error);
      return false;
    }
  }, [getInviteUrl]);

  return {
    inviteFriends,
    getInviteUrl,
  };
}