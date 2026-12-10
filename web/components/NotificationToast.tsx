"use client";

import { useContext, useMemo } from "react";
import { NotificationContext } from "./NotificationContext";

function formatNotificationTime(value?: string) {
  if (!value) return "Just now";
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
  return "Just now";
}

return new Intl.DateTimeFormat(undefined, {
hour: "numeric",
minute: "2-digit",
}).format(date);
}

export default function NotificationToast() {
  const { toast, dismissToast } = useContext(NotificationContext);
  
  const avatar = useMemo(() => {
    if (!toast) return "";
    
    return (
      toast.avatar ||
      toast.actors?.[0]?.avatar ||
      toast.sender?.avatar ||
      ""
    );
  
  }, [toast]);
  
  if (!toast) return null;
  
  return (
    <div
      role="status"
      aria-live="polite"
      onClick={dismissToast}
      className="
        fixed bottom-24 right-4 z-[9999]
        w-[calc(100%-32px)] max-w-sm
        flex items-center gap-3
        rounded-2xl border border-gray-200
        bg-white p-3.5 shadow-xl
        dark:border-gray-700 dark:bg-gray-800
        cursor-pointer
        animate-slide-in
      "
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        {avatar ? (
          <img
            src={avatar}
            alt=""
            className="h-11 w-11 rounded-full object-cover"
          />
        ) : (
          <div className="
            flex h-11 w-11 items-center justify-center
            rounded-full bg-blue-100 text-blue-600
            font-semibold dark:bg-blue-900 dark:text-blue-300
          ">
            {toast.actors?.[0]?.username?.[0]?.toUpperCase() || "T"}
          </div>
        )}
    
        {!toast.read && (
          <span className="
            absolute bottom-0 right-0
            h-3 w-3 rounded-full
            border-2 border-white bg-blue-500
            dark:border-gray-800
          " />
        )}
      </div>
    
      {/* Notification content */}
      <div className="min-w-0 flex-1">
        <p className="
          text-sm font-medium text-gray-900
          dark:text-white
          line-clamp-2
        ">
          {toast.message || "You have a new notification"}
        </p>
    
        <p className="mt-1 text-xs text-gray-400">
          {formatNotificationTime(toast.created_at)}
        </p>
      </div>
    
      {/* Dismiss indicator */}
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={(event) => {
          event.stopPropagation();
          dismissToast();
        }}
        className="
          shrink-0 text-gray-400
          hover:text-gray-700
          dark:hover:text-gray-200
        "
      >
        ×
      </button>
    </div>
  
  );
}