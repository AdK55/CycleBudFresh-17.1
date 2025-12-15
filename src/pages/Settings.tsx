import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import { NotificationsSection } from '@/components/settings/NotificationsSection';
import { LogOut } from 'lucide-react';

export default function Settings() {
  const { user, profile, signOut, loading } = useAuth();

  if (loading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const tierLabels: Record<string, string> = { 
    free: 'Free (1 person)', 
    premium_10: 'Standard - $1/mo (2-10 people)', 
    premium_100: 'Plus - $5/mo (up to 100 people)' 
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">⚙️ Settings</h1>

        <NotificationsSection />

        <Card className="glass">
          <CardHeader><CardTitle>Account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p>{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Subscription</p>
              <p>{tierLabels[profile?.subscription_tier || 'free']}</p>
            </div>
            <div className="pt-4 border-t">
              <Button 
                variant="destructive" 
                onClick={signOut}
                className="gap-2"
                aria-label="Sign out of your account"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
