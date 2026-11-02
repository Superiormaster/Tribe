import React, {
  createContext,
  useContext,
  useState,
} from "react";

import AccountSwitcherModal from "@/components/AccountSwitcherModal";

type AccountSwitcherContextType = {
  openSwitcher: () => void;
  closeSwitcher: () => void;
};

const AccountSwitcherContext =
  createContext<AccountSwitcherContextType | null>(
    null
  );

export function AccountSwitcherProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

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

export const useAccountSwitcher =
  (): AccountSwitcherContextType => {
    const context = useContext(
      AccountSwitcherContext
    );

    if (!context) {
      throw new Error(
        "useAccountSwitcher must be used inside AccountSwitcherProvider"
      );
    }

    return context;
  };