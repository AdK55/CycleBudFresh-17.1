import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { getSubscriptionLimit } from '@/lib/cycle-utils';
import { Skeleton } from '@/components/ui/skeleton';

export default function FrontPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading } = useTrackedPersons();

  if (authLoading || personsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-48" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If there are persons, check for front page preference first
  if (persons.length > 0) {
    const currentTier = profile?.subscription_tier || 'free';
    const limit = getSubscriptionLimit(currentTier);
    
    const frontPagePersonId = localStorage.getItem('frontPagePersonId');
    const frontPagePerson = frontPagePersonId 
      ? persons.find(p => p.id === frontPagePersonId)
      : null;
    
    // If stored front page person doesn't exist or is locked, clear the preference
    if (frontPagePersonId) {
      if (!frontPagePerson) {
        localStorage.removeItem('frontPagePersonId');
      } else {
        const personIndex = persons.findIndex(p => p.id === frontPagePersonId);
        if (personIndex >= limit) {
          // Front page person is locked, clear preference
          localStorage.removeItem('frontPagePersonId');
        }
      }
    }
    
    // Find first unlocked person
    const unlockedPerson = persons.find((_, index) => index < limit);
    
    if (unlockedPerson) {
      // Use front page person if it exists and is unlocked, otherwise use first unlocked person
      const personToShow = (frontPagePerson && persons.findIndex(p => p.id === frontPagePersonId) < limit) 
        ? frontPagePerson 
        : unlockedPerson;
      return <Navigate to={`/person/${personToShow.id}`} replace />;
    }
  }

  // Otherwise, redirect to dashboard to add first person
  return <Navigate to="/dashboard" replace />;
}

