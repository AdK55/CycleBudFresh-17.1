import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { RefreshCw, Download, Users } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  id: string;
  user_id: string;
  email: string | null;
  subscription_tier: string;
  created_at: string;
  updated_at: string;
  tracked_persons_count?: number;
}

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Note: This requires admin access or service role key
      // Due to RLS policies, regular users can only see their own profile
      // You may need to create a Supabase Edge Function with service role access
      // or temporarily grant admin access to view all profiles
      
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) {
        throw profilesError;
      }

      // Get tracked persons count for each user
      const usersWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count, error: countError } = await supabase
            .from('tracked_persons')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.user_id);

          return {
            ...profile,
            tracked_persons_count: countError ? 0 : (count || 0),
          };
        })
      );

      setUsers(usersWithCounts);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.message || 'Failed to fetch users. You may need admin access.');
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err.message || 'Failed to fetch users. This feature requires admin access.',
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Email', 'Subscription Tier', 'Tracked Persons', 'Created At', 'User ID'];
    const rows = users.map(u => [
      u.email || 'N/A',
      u.subscription_tier,
      u.tracked_persons_count?.toString() || '0',
      format(new Date(u.created_at), 'yyyy-MM-dd HH:mm:ss'),
      u.user_id,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `users_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (authLoading || loading) {
    return (
      <AppLayout>
        <div className="p-6 max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-96" />
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6" />
              Registered Users
            </h1>
            <p className="text-muted-foreground mt-1">
              View all users registered in the application
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchUsers} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            {users.length > 0 && (
              <Button onClick={exportToCSV} variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            )}
          </div>
        </div>

        {error && (
          <Card className="glass border-destructive">
            <CardContent className="pt-6">
              <div className="text-destructive">
                <p className="font-semibold">Error Loading Users</p>
                <p className="text-sm mt-1">{error}</p>
                <p className="text-xs mt-2 text-muted-foreground">
                  Note: Due to Row Level Security (RLS) policies, regular users can only view their own profile.
                  To view all users, you need to either:
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Use a Supabase Edge Function with service role key</li>
                    <li>Grant admin access to your user account</li>
                    <li>Temporarily modify RLS policies for admin users</li>
                  </ul>
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="glass">
          <CardHeader>
            <CardTitle>Users ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 && !error ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No users found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-sm font-semibold">Email</th>
                      <th className="text-left p-3 text-sm font-semibold">Subscription</th>
                      <th className="text-left p-3 text-sm font-semibold">Tracked Persons</th>
                      <th className="text-left p-3 text-sm font-semibold">Created At</th>
                      <th className="text-left p-3 text-sm font-semibold">User ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((userProfile) => (
                      <tr key={userProfile.id} className="border-b border-border/50 hover:bg-muted/50">
                        <td className="p-3 text-sm">
                          {userProfile.email || <span className="text-muted-foreground">No email</span>}
                        </td>
                        <td className="p-3 text-sm">
                          <span className="px-2 py-1 rounded-full text-xs bg-primary/10 text-primary">
                            {userProfile.subscription_tier}
                          </span>
                        </td>
                        <td className="p-3 text-sm">
                          {userProfile.tracked_persons_count || 0}
                        </td>
                        <td className="p-3 text-sm text-muted-foreground">
                          {format(new Date(userProfile.created_at), 'MMM d, yyyy HH:mm')}
                        </td>
                        <td className="p-3 text-sm font-mono text-xs text-muted-foreground">
                          {userProfile.user_id.substring(0, 8)}...
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle>Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{users.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Free Tier</p>
                <p className="text-2xl font-bold">
                  {users.filter(u => u.subscription_tier === 'free').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Premium Users</p>
                <p className="text-2xl font-bold">
                  {users.filter(u => u.subscription_tier !== 'free').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Tracked</p>
                <p className="text-2xl font-bold">
                  {users.reduce((sum, u) => sum + (u.tracked_persons_count || 0), 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

