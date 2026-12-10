import { useContext, useEffect } from "react";

import { UserContext } from "@/components/UserContext";
import { useNavigation } from "@/utils/useNavigation";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    user,
    authReady,
    authFailed,
    loadingUser,
  } = useContext(UserContext)!;

  const { replace } = useNavigation();

  useEffect(() => {
    console.log("ProtectedRoute", {
      authReady,
      loadingUser,
      authFailed,
      userId: user?.id,
    });

    if (!authReady || loadingUser) {
      return;
    }

    // Authentication explicitly failed.
    if (authFailed) {
      console.log(
        "ProtectedRoute: redirecting to login"
      );

      replace("/auth/login");
      return;
    }

    // No authenticated user: return to public landing page.
    if (!user?.id) {
      console.log(
        "ProtectedRoute: redirecting to landing page"
      );

      replace("/");
    }
  }, [
    authReady,
    loadingUser,
    authFailed,
    user?.id,
    replace,
  ]);

  // Wait for authentication initialization.
  if (!authReady || loadingUser) {
    return null;
  }

  // Never expose protected content to unauthenticated users.
  if (authFailed || !user?.id) {
    return null;
  }

  return children;
}