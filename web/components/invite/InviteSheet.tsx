"use client";

import { useEffect, useState } from "react";

import BottomSheet from "@/components/share/BottomSheet";

import {
  Copy,
  Share2,
} from "lucide-react";

import {
  FaWhatsapp,
  FaTelegram,
  FaFacebook,
  FaFacebookMessenger,
  FaXTwitter,
} from "react-icons/fa6";

import toast from "react-hot-toast";
import { useInvite } from "@/lib/useInvite";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function InviteSheet({
  open,
  onClose,
}: Props) {
  const { inviteFriends, getInviteUrl } = useInvite();

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadInviteUrl() {
      setLoading(true);

      try {
        const inviteUrl = await getInviteUrl();

        if (!cancelled) {
          setUrl(inviteUrl);
        }
      } catch (error) {
        console.error(
          "Could not load your referral link:",
          error
        );

        if (!cancelled) {
          setUrl("");
          toast.error(
            "Unable to load your invitation link. Please sign in and try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInviteUrl();

    return () => {
      cancelled = true;
    };
  }, [open, getInviteUrl]);

  const getShareText = () => `🚀 Tribe Is Finally Here!

Find your tribe, join communities, chat, watch reels and make new friends.

Join Tribe using my invitation link:
${url}`;

  const copyLink = async () => {
    if (!url || loading) return;

    try {
      await navigator.clipboard.writeText(url);

      toast.success("Invitation link copied!");
      onClose();
    } catch {
      toast.error(
        "Could not copy the link. Please try again."
      );
    }
  };

  const whatsapp = () => {
    if (!url || loading) return;

    const text = getShareText();

    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );

    onClose();
  };

  const telegram = () => {
    if (!url || loading) return;

    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(
        url
      )}&text=${encodeURIComponent(getShareText())}`,
      "_blank",
      "noopener,noreferrer"
    );

    onClose();
  };

  const facebook = () => {
    if (!url || loading) return;

    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        url
      )}`,
      "_blank",
      "noopener,noreferrer"
    );

    onClose();
  };

  const twitter = () => {
    if (!url || loading) return;

    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        getShareText()
      )}`,
      "_blank",
      "noopener,noreferrer"
    );

    onClose();
  };

  const messenger = () => {
    if (!url || loading) return;

    window.open(
      `fb-messenger://share?link=${encodeURIComponent(url)}`,
      "_blank"
    );

    onClose();
  };

  const nativeShare = async () => {
    if (!url || loading) return;

    const success = await inviteFriends();

    if (success) {
      onClose();
    }
  };

  const Item = ({
    icon,
    label,
    onClick,
  }: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={!url || loading}
      className="flex flex-col items-center gap-2 disabled:opacity-40"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl dark:bg-zinc-800">
        {icon}
      </div>

      <span className="text-center text-xs">
        {label}
      </span>
    </button>
  );

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
    >
      <div className="pb-8 px-5 text-gray-700 dark:text-gray-200">
        <h2 className="text-center text-lg font-semibold">
          Invite Friends
        </h2>

        {loading && (
          <p className="mt-4 text-center text-sm text-gray-500">
            Preparing your invitation link...
          </p>
        )}

        {!loading && !url && (
          <p className="mt-4 text-center text-sm text-red-500">
            Your invitation link could not be loaded.
            Please try again.
          </p>
        )}

        {!loading && url && (
          <div className="mt-4 break-all rounded-lg bg-gray-100 p-3 text-center text-sm dark:bg-zinc-800">
            {url}
          </div>
        )}

        <div className="mt-6 grid grid-cols-4 gap-y-6">
          <Item
            icon={<Copy />}
            label="Copy Link"
            onClick={copyLink}
          />

          <Item
            icon={<FaWhatsapp className="text-green-500" />}
            label="WhatsApp"
            onClick={whatsapp}
          />

          <Item
            icon={<FaTelegram className="text-sky-500" />}
            label="Telegram"
            onClick={telegram}
          />

          <Item
            icon={<FaFacebook className="text-blue-600" />}
            label="Facebook"
            onClick={facebook}
          />

          <Item
            icon={<FaXTwitter />}
            label="X"
            onClick={twitter}
          />

          <Item
            icon={<FaFacebookMessenger className="text-blue-500" />}
            label="Messenger"
            onClick={messenger}
          />

          <Item
            icon={<Share2 />}
            label="More"
            onClick={nativeShare}
          />
        </div>
      </div>
    </BottomSheet>
  );
}