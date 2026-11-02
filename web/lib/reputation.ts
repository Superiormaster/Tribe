import { apiRequest } from "@/utils/api";

export interface MyReputation {
  score: number;
  level: string;
  level_name: string;
  next_level: string | null;
  next_level_name: string | null;
  points_to_next_level: number;
}

export async function getMyReputation(): Promise<MyReputation> {
  return apiRequest<MyReputation>(
    "api/users/reputation/me/"
  );
}