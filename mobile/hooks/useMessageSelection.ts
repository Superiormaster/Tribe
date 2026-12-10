import { useState, useCallback } from 'react';

export function useMessageSelection() {
  const [selectedMessages, setSelectedMessages] =
    useState<Set<string>>(new Set());

  const toggleSelectMessage = useCallback(
    (id: string | number) => {
      const key = String(id);
  
      setSelectedMessages((previous) => {
        const next = new Set(previous);
  
        if (next.has(key)) {
          next.delete(key);
        } else {
          next.add(key);
        }
  
        return next;
      });
    },
    []
  );

  const clearSelection = () => {
    setSelectedMessages(new Set());
  };

  return {
    selectedMessages,
    toggleSelectMessage,
    clearSelection,
  };
}