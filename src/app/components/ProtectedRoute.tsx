import { Navigate } from "react-router";
import { useAuth } from "@/app/context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  // Only show loading on the very first auth check (app cold start)
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#FDFDFD] dark:bg-[#08080A]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-[2.5px] border-[#0047FF]/20 border-t-[#0047FF] animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
