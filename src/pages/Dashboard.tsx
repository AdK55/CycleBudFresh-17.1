import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { AppLayout } from '@/components/layout/AppLayout';
import { PersonCard } from '@/components/dashboard/PersonCard';
import { AddPersonDialog } from '@/components/dashboard/AddPersonDialog';
import { getSubscriptionLimit } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

export default function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading } = useTrackedPersons();

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const limit = getSubscriptionLimit(profile?.subscription_tier || 'free');
  const canAddMore = persons.length < limit;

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

        {!canAddMore && (
          <div className="p-4 rounded-lg bg-accent/10 border border-accent/30 text-sm">
            You've reached your limit of {limit} tracked {limit === 1 ? 'person' : 'people'}. 
            Upgrade to track more!
          </div>
        )}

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
