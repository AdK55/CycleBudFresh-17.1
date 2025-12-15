import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AnalyticsWrapper } from "@/components/AnalyticsWrapper";

import Auth from "./pages/Auth";
import Index from "./pages/Index";
import FrontPage from "./pages/FrontPage";
import Dashboard from "./pages/Dashboard";
import PersonDetail from "./pages/PersonDetail";
import Settings from "./pages/Settings";
import Admin from "./pages/Admin";
import PaymentPageNew from "./pages/PaymentPageNew";
import Cycle101 from "./pages/education/Cycle101";
import Hormones from "./pages/education/Hormones";
import LifeStages from "./pages/education/LifeStages";
import Support from "./pages/education/Support";
import FAQ from "./pages/education/FAQ";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ErrorBoundary>
              <AnalyticsWrapper>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/front-page" element={<FrontPage />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/person/:id" element={<PersonDetail />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/admin" element={<Admin />} />
                      <Route path="/payment" element={<PaymentPageNew />} />
                  <Route path="/education/cycle-101" element={<Cycle101 />} />
                  <Route path="/education/hormones" element={<Hormones />} />
                  <Route path="/education/life-stages" element={<LifeStages />} />
                  <Route path="/education/support" element={<Support />} />
                  <Route path="/education/faq" element={<FAQ />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AnalyticsWrapper>
            </ErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
