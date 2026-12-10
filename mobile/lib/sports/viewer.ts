import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

const VIEWER_ID_KEY = "tribe_sports_viewer_id";

export async function getAnonymousViewerId(): Promise<string> {
  let viewerId = await AsyncStorage.getItem(VIEWER_ID_KEY);
  
  if (!viewerId) {
    viewerId = Crypto.randomUUID();

    await AsyncStorage.setItem(VIEWER_ID_KEY, viewerId);
  
  }
  
  return viewerId;
}