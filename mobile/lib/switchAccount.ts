import { DeviceEventEmitter } from "react-native";

import {
  apiRequest,
  setAccessToken,
} from "@/utils/api";

import {
  getRefreshToken,
  storeRefreshToken,
} from "@/lib/keyStore";

import { setActiveAccount } from "@/utils/accounts";

import { updateSocketAccessToken } from "@/lib/globalSocket/updateSocketAccessToken";

export const switchAccount = async (email: string) => {
  const refresh = await getRefreshToken(email);

  if (!refresh) {
    throw new Error(
      "No saved session found for this account. Please log in again."
    );
  }

  const res = await apiRequest("api/users/refresh/", {
    method: "POST",
    data: { refresh },
  });

  if (!res?.access) {
    throw new Error("Unable to refresh this account's session.");
  }

  setAccessToken(res.access);

  updateSocketAccessToken(res.access);

  if (res.refresh) {
    await storeRefreshToken(email, res.refresh);
  }

  await setActiveAccount(email);

  DeviceEventEmitter.emit("auth-changed");
};