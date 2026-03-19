import { Navigate } from "react-router";
import { useAuth } from "@/app/context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#050505]">
        <div className="flex flex-col items-center gap-4">
          {/* Floating ring loader */}
          <div className="w-12 h-12 rounded-full border-[3px] border-blue-600/20 border-t-blue-600 animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
