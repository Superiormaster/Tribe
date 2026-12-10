import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import AccountSwitcherModal from "@/components/AccountSwitcherModal";

import { UserContext } from "@/components/UserContext";

import {
  saveAccount,
  setActiveAccount,
} from "@/utils/accounts";

type AccountSwitcherContextType = {
  openSwitcher: () => void;
  closeSwitcher: () => void;
};

const AccountSwitcherContext =
  createContext<AccountSwitcherContextType | null>(null);

export function AccountSwitcherProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const userContext = useContext(UserContext);

  const user = userContext?.user;
  const authLoading = userContext?.loadingUser ?? true;

  // Synchronize the authenticated account whenever
  // UserContext becomes available or changes.
  useEffect(() => {
    if (authLoading || !user?.email) {
      return;
    }

    let cancelled = false;

    const syncActiveAccount = async () => {
      try {
        const accountType =
          user.auth_provider === "google"
            ? "google"
            : "password";

        await saveAccount(user, accountType);

        if (cancelled) return;

        await setActiveAccount(user.email);
      } catch (error) {
        console.error(
          "Failed to synchronize active account:",
          error
        );
      }
    };

    void syncActiveAccount();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    user?.email,
    user?.username,
    user?.avatar,
    user?.auth_provider,
    authLoading,
  ]);

  const openSwitcher = () => {
    setOpen(true);
  };

  const closeSwitcher = () => {
    setOpen(false);
  };

  return (
    <AccountSwitcherContext.Provider
      value={{
        openSwitcher,
        closeSwitcher,
      }}
    >
      {children}

      <AccountSwitcherModal
        open={open}
        onClose={closeSwitcher}
      />
    </AccountSwitcherContext.Provider>
  );
}

export const useAccountSwitcher = () => {
  const context = useContext(AccountSwitcherContext);

  if (!context) {
    throw new Error(
      "useAccountSwitcher must be used inside AccountSwitcherProvider"
    );
  }

  return context;
};