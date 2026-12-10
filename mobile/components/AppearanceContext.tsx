import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";

type Appearance = "system" | "light" | "dark";

interface AppearanceContextType {
  selectedAppearance: Appearance;
  setAppearance: (appearance: Appearance) => Promise<void>;
}

const APPEARANCE_STORAGE_KEY = "tribe_appearance";

const AppearanceContext = createContext<AppearanceContextType | undefined>(
  undefined
);

export function AppearanceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { setColorScheme } = useColorScheme();

  const [selectedAppearance, setSelectedAppearance] =
    useState<Appearance>("system");

  const [ready, setReady] = useState(false);

  // Restore the saved appearance when the app starts.
  useEffect(() => {
    let mounted = true;

    const restoreAppearance = async () => {
      try {
        const savedAppearance = await AsyncStorage.getItem(
          APPEARANCE_STORAGE_KEY
        );

        const appearance: Appearance =
          savedAppearance === "light" || savedAppearance === "dark"
            ? savedAppearance
            : "system";

        if (mounted) {
          setSelectedAppearance(appearance);
          setColorScheme(appearance);
        }
      } catch (error) {
        console.error("Failed to restore appearance:", error);

        if (mounted) {
          setSelectedAppearance("system");
          setColorScheme("system");
        }
      } finally {
        if (mounted) {
          setReady(true);
        }
      }
    };

    restoreAppearance();

    return () => {
      mounted = false;
    };
  }, [setColorScheme]);

  // Update the theme and persist the user's preference.
  const setAppearance = useCallback(
    async (appearance: Appearance) => {
      setSelectedAppearance(appearance);
      setColorScheme(appearance);

      try {
        await AsyncStorage.setItem(
          APPEARANCE_STORAGE_KEY,
          appearance
        );
      } catch (error) {
        console.error("Failed to save appearance:", error);
      }
    },
    [setColorScheme]
  );

  // Wait for the saved preference before rendering the app.
  if (!ready) {
    return null;
  }

  return (
    <AppearanceContext.Provider
      value={{
        selectedAppearance,
        setAppearance,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const context = useContext(AppearanceContext);

  if (!context) {
    throw new Error(
      "useAppearance must be used inside AppearanceProvider"
    );
  }

  return context;
}