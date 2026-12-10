// types/chat.ts
import {
  UserRole,
} from "@/utils/chat/messageContract";

export interface ChatUser {
  id: number;
  username: string;
  avatar?: string;
  status?: string;
  role?: UserRole;
  last_seen?: string | null;
  is_message_blocked?: boolean;
  blocked_me?: boolean;
}