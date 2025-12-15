import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { Skeleton } from '@/components/ui/skeleton';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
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
    const frontPagePersonId = localStorage.getItem('frontPagePersonId');
    const frontPagePerson = frontPagePersonId 
      ? persons.find(p => p.id === frontPagePersonId)
      : null;
    
    // If stored front page person doesn't exist, clear the preference
    if (frontPagePersonId && !frontPagePerson) {
      localStorage.removeItem('frontPagePersonId');
    }
    
    // Use front page person if found, otherwise use first person
    const personToShow = frontPagePerson || persons[0];
    return <Navigate to={`/person/${personToShow.id}`} replace />;
  }

  // Otherwise, go to dashboard to add first person
  return <Navigate to="/dashboard" replace />;
};

export default Index;
