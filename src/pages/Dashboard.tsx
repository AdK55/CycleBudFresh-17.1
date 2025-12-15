import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { AppLayout } from '@/components/layout/AppLayout';
import { PersonCard } from '@/components/dashboard/PersonCard';
import { AddPersonDialog } from '@/components/dashboard/AddPersonDialog';
import { UpgradeDialog } from '@/components/dashboard/UpgradeDialog';
import { getSubscriptionLimit, getNextTier, SUBSCRIPTION_TIERS } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';

export default function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading } = useTrackedPersons();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const currentTier = profile?.subscription_tier || 'free';
  const limit = getSubscriptionLimit(currentTier);
  const canAddMore = persons.length < limit;
  const nextTier = getNextTier(currentTier, persons.length);

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Track the cycles of the women in your life</p>
          </div>
          <AddPersonDialog disabled={!canAddMore} />
        </div>

        {!canAddMore && nextTier && (
          <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between">
            <div>
              <p className="font-medium">You've reached your limit of {limit} {limit === 1 ? 'person' : 'people'}</p>
              <p className="text-sm text-muted-foreground">
                Upgrade to {SUBSCRIPTION_TIERS[nextTier].name} for ${SUBSCRIPTION_TIERS[nextTier].price}/mo to track {SUBSCRIPTION_TIERS[nextTier].description}
              </p>
            </div>
            <Button onClick={() => setUpgradeOpen(true)} className="gap-2">
              <Sparkles className="h-4 w-4" />
              Upgrade
            </Button>
          </div>
        )}

        <UpgradeDialog
          open={upgradeOpen}
          onOpenChange={setUpgradeOpen}
          currentTier={currentTier}
          suggestedTier={nextTier || 'premium_10'}
        />

        {personsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : persons.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-4xl mb-4">🌙</p>
            <p>No one tracked yet. Add someone to get started!</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {persons.map((person) => (
              <PersonCard key={person.id} person={person} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
