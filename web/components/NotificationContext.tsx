"use client";

import {
createContext,
useState,
useMemo,
useContext,
useEffect,
useCallback,
useRef,
ReactNode,
} from "react";

import { apiRequest } from "@/utils/api";
import { UserContext } from "@/components/UserContext";
import { connectNotificationSocket } from "@/lib/notifications-socket";

import { usePushNotifications } from "@/utils/notifications/usePushNotifications";
import { useNetwork } from "@/components/networkConnection/NetworkContext";

interface NotificationContextType {
  notifications: any[];
  count: number;
  setCount: React.Dispatch<React.SetStateAction<number>>;
  addNotification: (n: any) => void;
  toast: any | null;
  dismissToast: () => void;
  refreshNotificationCount: () => Promise<void>;
}

export const NotificationContext =
  createContext<NotificationContextType>({
    notifications: [],
    count: 0,
    setCount: () => {},
    addNotification: () => {},
    toast: null,
    dismissToast: () => {},
    refreshNotificationCount: async () => {},
});

export const NotificationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [toast, setToast] = useState<any | null>(null);
  const [count, setCount] = useState(0);
  
  const { user } = useContext(UserContext) || {};
  const { isOnline } = useNetwork();
  
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  usePushNotifications(user?.id);
  
  const dismissToast = useCallback(() => {
    setToast(null);
    
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
  
  }, []);
  
  const refreshNotificationCount = useCallback(async () => {
    if (!user?.id || !isOnline) return;
    
    try {
      const data = await apiRequest("api/notifications/?page=1");
    
      if (typeof data?.unread_count === "number") {
        setCount(data.unread_count);
      }
    
      if (Array.isArray(data?.results)) {
        setNotifications(data.results);
      }
    } catch (error) {
      console.error(
        "[Notifications] Failed to refresh:",
        error
      );
    }
  
  }, [user?.id, isOnline]);
  
  const addNotification = useCallback((notification: any) => {
    if (!notification?.id && !notification?.group_key) {
      console.warn(
      "[Notifications] Invalid notification:",
        notification
      );
      return;
    }
    
    setNotifications((prev) => {
      const existingIndex = prev.findIndex((item) => {
        if (
          notification.group_key &&
          item.group_key === notification.group_key
        ) {
          return true;
        }
    
        return (
          item.id === notification.id &&
          notification.id != null
        );
      });
    
      const isExisting = existingIndex !== -1;
    
      const existing = isExisting
        ? prev[existingIndex]
        : null;
    
      const wasRead = existing?.read ?? true;
    
      const updatedNotification = {
        ...existing,
        ...notification,
        read: false,
      };
    
      if (!isExisting) {
        setCount((current) => current + 1);
      } else if (wasRead) {
        setCount((current) => current + 1);
      }
    
      /*
       * Show a toast for incoming notifications,
       * including grouped notifications.
       */
      setToast(updatedNotification);
    
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    
      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
        toastTimeoutRef.current = null;
      }, 5000);
    
      if (!isExisting) {
        return [
          updatedNotification,
          ...prev,
        ];
      }
    
      return prev.map((item, index) =>
        index === existingIndex
          ? updatedNotification
          : item
      );
    });
  
  }, []);
  
  /*
  
  * Initial notification loading.
  */
  useEffect(() => {
    if (!user?.id || !isOnline) return;
  
    refreshNotificationCount();
  
  }, [user?.id, isOnline, refreshNotificationCount]);
  
  /*
  
  * WebSocket connection.
  */
  useEffect(() => {
    if (!user?.id) return;
  
    let ws: WebSocket | null = null;
    let cancelled = false;
    
    const connect = async () => {
      try {
        ws = await connectNotificationSocket();
    
        if (!ws || cancelled) {
          ws?.close();
          return;
        }
    
        ws.onmessage = (event) => {
          try {
            const notification = JSON.parse(event.data);
    
            console.log(
              "[Notifications] LIVE:",
              notification
            );
    
            addNotification(notification);
          } catch (error) {
            console.error(
              "[Notifications] Invalid socket data:",
              error
            );
          }
        };
    
        ws.onerror = (error) => {
          console.error(
            "[Notifications] WebSocket error:",
            error
          );
        };
      } catch (error) {
        console.error(
          "[Notifications] Socket connection failed:",
          error
        );
      }
    };
    
    connect();
    
    return () => {
      cancelled = true;
    
      ws?.close();
    
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = null;
      }
    };
  
  }, [user?.id, addNotification]);
  
  const value = useMemo(
    () => ({
      notifications,
      count,
      setCount,
      addNotification,
      toast,
      dismissToast,
      refreshNotificationCount,
    }),
    [
      notifications,
      count,
      addNotification,
      toast,
      dismissToast,
      refreshNotificationCount,
    ]
  );
  
  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};