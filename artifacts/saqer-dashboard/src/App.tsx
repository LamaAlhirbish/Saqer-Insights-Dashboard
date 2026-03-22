import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FilterProvider } from "@/contexts/FilterContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Overview from "@/pages/Overview";
import Dashboard from "@/pages/Dashboard";
import PlaceholderPage from "@/pages/PlaceholderPage";
import Login from "@/pages/Login";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import EmailDetail from "@/pages/EmailDetail";
import UserManagement from "@/pages/UserManagement";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/">
        <ProtectedRoute><Overview /></ProtectedRoute>
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      </Route>
      <Route path="/email/:id">
        {(params) => <ProtectedRoute><EmailDetail {...params} /></ProtectedRoute>}
      </Route>
      <Route path="/emails">
        <ProtectedRoute><PlaceholderPage title="Mailbox Operations" /></ProtectedRoute>
      </Route>
      <Route path="/analytics">
        <ProtectedRoute><PlaceholderPage title="Advanced Analytics" /></ProtectedRoute>
      </Route>
      <Route path="/insights">
        <ProtectedRoute><PlaceholderPage title="AI Insights Deep Dive" /></ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute><PlaceholderPage title="System Settings" /></ProtectedRoute>
      </Route>
      <Route path="/users">
        <ProtectedRoute><UserManagement /></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <FilterProvider>
            <div className="dark">
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
              <Toaster />
            </div>
          </FilterProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
