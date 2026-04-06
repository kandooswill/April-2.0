import { createBrowserRouter } from "react-router";
import { Dashboard } from "./components/Dashboard";
import { Inventory } from "./components/Inventory";
import { Invoicing } from "./components/Invoicing";
import { Vendors } from "./components/Vendors";
import { Settings } from "./components/Settings";
import { Layout } from "./components/Layout";
import { Login } from "./components/Login";
import { AuthCallback } from "./components/AuthCallback";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { NotFound } from "./components/NotFound";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Landing } from "./components/Landing";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Landing,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/auth/callback",
    Component: AuthCallback,
  },
  {
    path: "/app",
    element: (
      <ErrorBoundary>
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      </ErrorBoundary>
    ),
    children: [
      { index: true, Component: Dashboard },
      { path: "inventory", Component: Inventory },
      { path: "invoicing", Component: Invoicing },
      { path: "vendors", Component: Vendors },
      { path: "settings", Component: Settings },
    ],
  },
  {
    path: "*",
    Component: NotFound,
  },
]);
