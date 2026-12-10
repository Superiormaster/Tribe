import {
  createContext,
  ReactNode,
  useContext,
} from "react";

import { UserContext } from "@/components/UserContext";
import { useGlobalSocket } from "@/lib/globalSocket/useGlobalSocket";

type GlobalSocketContextType = {
  socketRef: ReturnType<
    typeof useGlobalSocket
  >["socketRef"];

  presence: ReturnType<
    typeof useGlobalSocket
  >["presence"];
};

const GlobalSocketContext =
  createContext<GlobalSocketContextType | null>(
    null
  );

export default function GlobalSocketProvider({
  children,
}: {
  children: ReactNode;
}) {
  const userContext = useContext(UserContext);

  if (!userContext) {
    throw new Error(
      "GlobalSocketProvider must be used inside UserProvider"
    );
  }

  const { user } = userContext;

  const globalSocket = useGlobalSocket(user);

  if (!globalSocket?.socketRef) {
    throw new Error(
      "GlobalSocketProvider: useGlobalSocket did not return socketRef"
    );
  }

  return (
    <GlobalSocketContext.Provider
      value={{
        socketRef: globalSocket.socketRef,
        presence: globalSocket.presence,
      }}
    >
      {children}
    </GlobalSocketContext.Provider>
  );
}

export function useGlobalSocketContext() {
  const context = useContext(GlobalSocketContext);

  if (!context) {
    throw new Error(
      "useGlobalSocketContext must be used inside GlobalSocketProvider"
    );
  }

  return context;
}