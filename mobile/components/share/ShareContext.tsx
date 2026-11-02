import React, {
  createContext,
  useContext,
  useState,
} from "react";

import ShareSheet from "@/components/share/ShareSheet";

type ShareContextType = {
  showShare: (post: any) => void;
};

const ShareContext =
  createContext<ShareContextType | null>(
    null
  );

export function ShareProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [post, setPost] =
    useState<any>(null);

  const [open, setOpen] =
    useState(false);

  const showShare = (post: any) => {
    setPost(post);
    setOpen(true);
  };

  const closeShare = () => {
    setOpen(false);
    setPost(null);
  };

  return (
    <ShareContext.Provider
      value={{ showShare }}
    >
      {children}

      <ShareSheet
        open={open}
        post={post}
        onClose={closeShare}
      />
    </ShareContext.Provider>
  );
}

export const useShareSheet = () => {
  const context =
    useContext(ShareContext);

  if (!context) {
    throw new Error(
      "useShareSheet must be used inside ShareProvider"
    );
  }

  return context;
};