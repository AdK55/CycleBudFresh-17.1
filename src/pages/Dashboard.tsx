import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { usePayment } from '@/hooks/usePayment';
import { AppLayout } from '@/components/layout/AppLayout';
import { PersonCard } from '@/components/dashboard/PersonCard';
import { UpgradeDialog } from '@/components/dashboard/UpgradeDialog';
import { getSubscriptionLimit, getNextTier, SUBSCRIPTION_TIERS } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sparkles, Plus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { checkAllPersonsForNewCycles } from '@/lib/notification-utils';

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading, addPerson } = useTrackedPersons();
  const { verifyPayPalPayment } = usePayment();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [name, setName] = useState('');
  const [lastPeriodDate, setLastPeriodDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [addingTestPeople, setAddingTestPeople] = useState(false);

  // Handle PayPal checkout return
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const paymentId = searchParams.get('paymentId');
    const payerId = searchParams.get('PayerID');

    if (paymentStatus === 'success' && paymentId && payerId) {
      // Verify the PayPal payment
      verifyPayPalPayment(paymentId, payerId).then(() => {
        // Remove query params after verification
        setSearchParams({});
      }).catch(() => {
        setSearchParams({});
      });
    } else if (paymentStatus === 'canceled') {
      // User canceled checkout
      setSearchParams({});
    }
  }, [searchParams, verifyPayPalPayment, setSearchParams]);

  // Check for new cycles and create notifications
  useEffect(() => {
    if (!personsLoading && persons.length > 0) {
      // Check for new cycles (runs silently in background)
      checkAllPersonsForNewCycles(persons).catch((error) => {
        console.error('Error checking for new cycles:', error);
      });
    }
  }, [persons, personsLoading]);

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const currentTier = profile?.subscription_tier || 'free';
  const limit = getSubscriptionLimit(currentTier);
  const canAddMore = persons.length < limit;
  const nextTier = getNextTier(currentTier, persons.length);

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !lastPeriodDate) return;

    // Check if user is at their limit
    if (persons.length >= limit) {
      setUpgradeOpen(true);
      return;
    }

    setLoading(true);
    const { error } = await addPerson({
      name,
      last_period_date: lastPeriodDate,
      cycle_length: 28,
      period_length: 5,
      birth_year: null,
      notes: null,
    });

    if (!error) {
      setName('');
      setLastPeriodDate('');
    }
    setLoading(false);
  };

  const handleAddTestPeople = async () => {
    setAddingTestPeople(true);
    const testPeople = [
      { name: 'Tara', lastPeriodDate: '2025-01-01' },
      { name: 'Becky', lastPeriodDate: '2025-01-05' },
      { name: 'Louisa', lastPeriodDate: '2025-01-10' },
      { name: 'Sarah', lastPeriodDate: '2025-01-15' },
      { name: 'Nathan', lastPeriodDate: '2025-01-20' },
      { name: 'Kimi', lastPeriodDate: '2025-01-25' },
      { name: 'Candy', lastPeriodDate: '2025-01-28' },
      { name: 'Tiffany', lastPeriodDate: '2025-02-01' },
      { name: 'Test Person 9', lastPeriodDate: '2025-02-05' },
      { name: 'Test Person 10', lastPeriodDate: '2025-02-10' },
    ];

    let addedCount = 0;
    let errorCount = 0;

    for (const person of testPeople) {
      try {
        const { error } = await addPerson({
          name: person.name,
          last_period_date: person.lastPeriodDate,
          cycle_length: 28,
          period_length: 5,
          birth_year: null,
          notes: null,
        });

        if (error) {
          console.error(`Error adding ${person.name}:`, error);
          errorCount++;
        } else {
          addedCount++;
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Exception adding ${person.name}:`, error);
        errorCount++;
      }
    }
    
    setAddingTestPeople(false);
    
    // Show summary
    if (addedCount > 0) {
      console.log(`Successfully added ${addedCount} people`);
    }
    if (errorCount > 0) {
      console.error(`Failed to add ${errorCount} people`);
    }
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto flex flex-col min-h-[calc(100vh-8rem)]">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Dashboard</h1>
              <p className="text-muted-foreground">Track the cycles of the women in your life</p>
            </div>
            <Button
              onClick={handleAddTestPeople}
              disabled={addingTestPeople}
              variant="outline"
              className="gap-2"
            >
              {addingTestPeople ? 'Adding...' : 'Add 10 Test People'}
            </Button>
          </div>
        </div>

        <div className="flex-1">
          {personsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 mt-6">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          ) : persons.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground mt-6">
              <p className="text-4xl mb-4">🌙</p>
              <p>No one tracked yet. Add someone to get started!</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 mt-6">
              {persons.map((person, index) => {
                // Determine if this person should be locked based on subscription tier
                // Free tier: limit 1, Standard: limit 10, Plus: limit 100
                const isLocked = index >= limit;
                
                return (
                  <PersonCard 
                    key={person.id} 
                    person={person} 
                    locked={isLocked}
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4 mt-6">
          {/* Centered Add Person Form */}
            <div className="flex justify-center">
            <Card className="glass w-full max-w-2xl">
              <CardContent className="p-6">
                <form onSubmit={handleAddPerson} className="flex items-end gap-4 flex-wrap">
                  <div className="flex-1 min-w-[200px]">
                    <label htmlFor="name" className="text-sm text-muted-foreground mb-2 block">
                      Name
                    </label>
                    <Input
                      id="name"
                      placeholder="Her name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={!canAddMore || loading}
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <label htmlFor="lastPeriod" className="text-sm text-muted-foreground mb-2 block">
                      Last Period
                    </label>
                    <Input
                      id="lastPeriod"
                      type="date"
                      value={lastPeriodDate}
                      onChange={(e) => setLastPeriodDate(e.target.value)}
                      required
                      disabled={!canAddMore || loading}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={!canAddMore || loading}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    {loading ? 'Adding...' : 'Add Person'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {!canAddMore && (
            <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between">
              <div>
                {persons.length > 10 ? (
                  <>
                    <p className="font-medium">You've reached your limit of 10 persons</p>
                    <p className="text-sm text-muted-foreground">
                      Upgrade to Plus for ${SUBSCRIPTION_TIERS.premium_100.price}/mo to track {SUBSCRIPTION_TIERS.premium_100.description}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">You've reached your limit of {limit} {limit === 1 ? 'person' : 'people'}</p>
                    <p className="text-sm text-muted-foreground">
                      {nextTier && `Upgrade to ${SUBSCRIPTION_TIERS[nextTier].name} for $${SUBSCRIPTION_TIERS[nextTier].price}/mo to track ${SUBSCRIPTION_TIERS[nextTier].description}`}
                    </p>
                  </>
                )}
              </div>
              <Button 
                onClick={() => {
                  // If more than 10 people, suggest Plus tier, otherwise use nextTier
                  const suggestedTier = persons.length > 10 ? 'premium_100' : (nextTier || 'premium_10');
                  setUpgradeOpen(true);
                }} 
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Upgrade
              </Button>
            </div>
          )}
        </div>

        <UpgradeDialog
          open={upgradeOpen}
          onOpenChange={setUpgradeOpen}
          currentTier={currentTier}
          suggestedTier={persons.length > 10 ? 'premium_100' : (nextTier || 'premium_10')}
        />
      </div>
    </AppLayout>
  );
}
