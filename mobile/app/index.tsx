import React, { useContext } from "react";
import { Redirect } from "expo-router";

import { UserContext } from "@/components/UserContext";
import LoadingScreen from "@/components/LoadingScreen";

export default function Index() {
  const {
    user,
    authReady,
    loadingUser,
  } = useContext(UserContext)!;

  // Wait until authentication has been checked.
  if (!authReady || loadingUser) {
    return <LoadingScreen />;
  }

  // Registered and authenticated user.
  if (user) {
    return <Redirect href="/main/home" />;
  }

  // First-time visitor or logged-out user.
  return <Redirect href="/landing" />;
}