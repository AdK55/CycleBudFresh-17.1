import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AnalyticsWrapper } from "@/components/AnalyticsWrapper";
import { Skeleton } from "@/components/ui/skeleton";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";

// Lazy load routes for code splitting
const Auth = lazy(() => import("./pages/Auth"));
const Index = lazy(() => import("./pages/Index"));
const FrontPage = lazy(() => import("./pages/FrontPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const PersonDetail = lazy(() => import("./pages/PersonDetail"));
const Settings = lazy(() => import("./pages/Settings"));
const Admin = lazy(() => import("./pages/Admin"));
const PaymentPageNew = lazy(() => import("./pages/PaymentPageNew"));
const Cycle101 = lazy(() => import("./pages/education/Cycle101"));
const Hormones = lazy(() => import("./pages/education/Hormones"));
const LifeStages = lazy(() => import("./pages/education/LifeStages"));
const Support = lazy(() => import("./pages/education/Support"));
const FAQ = lazy(() => import("./pages/education/FAQ"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Loading fallback component
const RouteLoadingFallback = () => (
  <div className="min-h-screen bg-background p-6">
    <Skeleton className="h-8 w-48 mb-4" />
    <Skeleton className="h-96 w-full" />
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AnalyticsWrapper>
              <AnalyticsTracker />
              {/* Skip to main content link for accessibility */}
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
              >
                Skip to main content
              </a>
              <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                  <Route path="/" element={<ErrorBoundary><Index /></ErrorBoundary>} />
                  <Route path="/auth" element={<ErrorBoundary><Auth /></ErrorBoundary>} />
                  <Route path="/front-page" element={<ErrorBoundary><FrontPage /></ErrorBoundary>} />
                  <Route path="/dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
                  <Route path="/person/:id" element={<ErrorBoundary><PersonDetail /></ErrorBoundary>} />
                  <Route path="/settings" element={<ErrorBoundary><Settings /></ErrorBoundary>} />
                  <Route path="/admin" element={<ErrorBoundary><Admin /></ErrorBoundary>} />
                  <Route path="/payment" element={<ErrorBoundary><PaymentPageNew /></ErrorBoundary>} />
                  <Route path="/education/cycle-101" element={<ErrorBoundary><Cycle101 /></ErrorBoundary>} />
                  <Route path="/education/hormones" element={<ErrorBoundary><Hormones /></ErrorBoundary>} />
                  <Route path="/education/life-stages" element={<ErrorBoundary><LifeStages /></ErrorBoundary>} />
                  <Route path="/education/support" element={<ErrorBoundary><Support /></ErrorBoundary>} />
                  <Route path="/education/faq" element={<ErrorBoundary><FAQ /></ErrorBoundary>} />
                  <Route path="*" element={<ErrorBoundary><NotFound /></ErrorBoundary>} />
                </Routes>
              </Suspense>
            </AnalyticsWrapper>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
