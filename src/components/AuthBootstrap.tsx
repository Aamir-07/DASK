import { useEffect } from "react";
import { useAuth } from "@/store/auth";

export const AuthBootstrap = ({ children }: { children: React.ReactNode }) => {
  const restoreSession = useAuth((s) => s.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return <>{children}</>;
};
