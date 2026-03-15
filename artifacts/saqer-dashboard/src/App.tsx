import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FilterProvider } from "@/contexts/FilterContext";
import Overview from "@/pages/Overview";
import Dashboard from "@/pages/Dashboard";
import PlaceholderPage from "@/pages/PlaceholderPage";
import Login from "@/pages/Login";
import EmailDetail from "@/pages/EmailDetail";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Overview} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/login" component={Login} />
      <Route path="/email/:id" component={EmailDetail} />
      <Route path="/emails">
        <PlaceholderPage title="Mailbox Operations" />
      </Route>
      <Route path="/analytics">
        <PlaceholderPage title="Advanced Analytics" />
      </Route>
      <Route path="/insights">
        <PlaceholderPage title="AI Insights Deep Dive" />
      </Route>
      <Route path="/settings">
        <PlaceholderPage title="System Settings" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <FilterProvider>
          <div className="dark">
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </div>
        </FilterProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
