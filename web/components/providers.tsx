"use client";

import {
  QueryClient,
  QueryClientProvider,
  onlineManager,
} from "@tanstack/react-query";

import { useState } from "react";

export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState( 
    () => new QueryClient({ defaultOptions: { 
        queries: {
          staleTime: 1000 * 60 * 5, 
          gcTime: 1000 * 60 * 30, 
          retry: 2, 
          refetchOnWindowFocus: false,
          refetchOnReconnect: true, 
          refetchOnMount: true, 
        }, 
      }, 
    }) 
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}