import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { RefreshCw, Download, Users, DollarSign, TrendingUp, Calendar } from 'lucide-react';
import { format, endOfWeek, eachWeekOfInterval } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PaymentAnalytics } from './admin/PaymentAnalytics';

interface UserProfile {
  id: string;
  user_id: string;
  email: string | null;
  subscription_tier: string;
  created_at: string;
  updated_at: string;
  tracked_persons_count?: number;
  last_login_at?: string | null;
  login_count?: number;
  total_session_time?: number;
  last_ip_address?: string | null;
  last_country?: string | null;
  last_device_type?: string | null;
  analytics_metadata?: Record<string, any>;
  analytics?: UserAnalytics;
  payment_info?: PaymentSummary;
}

interface UserAnalytics {
  ip_address?: string;
  user_agent?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  region?: string;
  timezone?: string;
  referrer?: string;
  landing_page?: string;
  page_views?: number;
  last_activity?: string;
  session_duration?: number;
}

interface PaymentSummary {
  total_payments: number;
  total_amount: number;
  last_payment_date?: string;
  last_payment_amount?: number;
  subscription_status: string;
  payment_method?: string;
}

interface PaymentTransaction {
  id: string;
  user_id: string;
  subscription_tier: string;
  amount: number;
  currency: string;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_subscription_id: string | null;
  status: string;
  receipt_number: string;
  created_at: string;
  user_email?: string | null;
}

interface WeeklyStats {
  weekStart: Date;
  weekEnd: Date;
  totalRevenue: number;
  subscriberCount: number;
  transactionCount: number;
}

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
    fetchPayments();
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

      // Get tracked persons count, analytics, and payment info for each user
      const usersWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          // Get tracked persons count
          const { count, error: countError } = await supabase
            .from('tracked_persons')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.user_id);

          // Get analytics data
          const { data: analytics } = await supabase
            .from('user_analytics')
            .select('*')
            .eq('user_id', profile.user_id)
            .order('last_activity', { ascending: false })
            .limit(1)
            .single();

      // Get payment summary (only if table exists)
      let payments = null;
      try {
        const { data: paymentData, error: paymentError } = await supabase
          .from('payment_transactions')
          .select('amount, created_at, status')
          .eq('user_id', profile.user_id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false });
        
        // Only use data if no error (ignore if table doesn't exist)
        if (!paymentError) {
          payments = paymentData;
        }
      } catch {
        // Table doesn't exist, continue without payment data
        payments = null;
      }

          const totalPayments = payments?.length || 0;
          const totalAmount = payments?.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0) || 0;
          const lastPayment = payments && payments.length > 0 ? payments[0] : null;

          const paymentInfo: PaymentSummary = {
            total_payments: totalPayments,
            total_amount: totalAmount,
            last_payment_date: lastPayment?.created_at || undefined,
            last_payment_amount: lastPayment ? parseFloat(lastPayment.amount.toString()) : undefined,
            subscription_status: profile.subscription_tier,
            payment_method: 'Stripe',
          };

          return {
            ...profile,
            tracked_persons_count: countError ? 0 : (count || 0),
            analytics: analytics || undefined,
            payment_info: paymentInfo,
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

  const fetchPayments = async () => {
    setPaymentsLoading(true);
    try {
      // First, check if the table exists by attempting a simple query
      const { error: tableCheckError } = await supabase
        .from('payment_transactions')
        .select('id')
        .limit(1);

      // If table doesn't exist, show helpful error message
      if (tableCheckError) {
        // Check if it's a "table not found" error
        if (tableCheckError.message?.includes('could not find') || 
            tableCheckError.message?.includes('does not exist') ||
            tableCheckError.code === 'PGRST116') {
          throw new Error('PAYMENT_TABLE_MISSING');
        }
        throw tableCheckError;
      }

      // Fetch payment transactions
      const { data: transactions, error: transactionsError } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('status', 'completed')
        .order('created_at', { ascending: false });

      if (transactionsError) {
        throw transactionsError;
      }

      // Get user emails for each transaction
      const paymentsWithEmails = await Promise.all(
        (transactions || []).map(async (transaction) => {
          // Get user email from profiles
          const { data: profile } = await supabase
            .from('profiles')
            .select('email')
            .eq('user_id', transaction.user_id)
            .single();

          return {
            ...transaction,
            user_email: profile?.email || null,
          };
        })
      );

      setPayments(paymentsWithEmails);

      // Calculate weekly statistics
      calculateWeeklyStats(paymentsWithEmails);
    } catch (err: any) {
      console.error('Error fetching payments:', err);
      
      // Special handling for missing table
      if (err.message === 'PAYMENT_TABLE_MISSING' || 
          err.message?.includes('could not find') ||
          err.message?.includes('does not exist')) {
        toast({
          variant: 'destructive',
          title: 'Database Migration Required',
          description: 'The payment_transactions table does not exist. Please run the database migration.',
        });
        setPayments([]);
        setWeeklyStats([]);
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: err.message || 'Failed to fetch payment data.',
        });
      }
    } finally {
      setPaymentsLoading(false);
    }
  };

  const calculateWeeklyStats = (transactions: PaymentTransaction[]) => {
    if (transactions.length === 0) {
      setWeeklyStats([]);
      return;
    }

    // Get date range from oldest to newest transaction
    const dates = transactions.map(t => new Date(t.created_at));
    const oldestDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const newestDate = new Date(Math.max(...dates.map(d => d.getTime())));

    // Generate weeks from oldest date to now
    const weeks = eachWeekOfInterval(
      { start: oldestDate, end: new Date() },
      { weekStartsOn: 1 } // Monday
    );

    const stats: WeeklyStats[] = weeks.map(weekStart => {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      
      // Filter transactions for this week
      const weekTransactions = transactions.filter(t => {
        const transactionDate = new Date(t.created_at);
        return transactionDate >= weekStart && transactionDate <= weekEnd;
      });

      // Get unique subscribers (unique user_ids)
      const uniqueSubscribers = new Set(weekTransactions.map(t => t.user_id));

      return {
        weekStart,
        weekEnd,
        totalRevenue: weekTransactions.reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0),
        subscriberCount: uniqueSubscribers.size,
        transactionCount: weekTransactions.length,
      };
    });

    // Reverse to show most recent weeks first
    setWeeklyStats(stats.reverse());
  };

  const exportToCSV = () => {
    const headers = [
      'Email',
      'Subscription Tier',
      'Tracked Persons',
      'Country',
      'City',
      'Device Type',
      'Browser',
      'OS',
      'IP Address',
      'Total Payments',
      'Payment Amount',
      'Last Payment Date',
      'Login Count',
      'Last Login',
      'Page Views',
      'Referrer',
      'Created At',
      'User ID'
    ];
    const rows = users.map(u => [
      u.email || 'N/A',
      u.subscription_tier,
      u.tracked_persons_count?.toString() || '0',
      u.analytics?.country || u.last_country || 'N/A',
      u.analytics?.city || 'N/A',
      u.analytics?.device_type || u.last_device_type || 'N/A',
      u.analytics?.browser || 'N/A',
      u.analytics?.os || 'N/A',
      u.analytics?.ip_address || u.last_ip_address || 'N/A',
      u.payment_info?.total_payments.toString() || '0',
      u.payment_info?.total_amount.toFixed(2) || '0.00',
      u.payment_info?.last_payment_date ? format(new Date(u.payment_info.last_payment_date), 'yyyy-MM-dd HH:mm:ss') : 'N/A',
      u.login_count?.toString() || '0',
      u.last_login_at ? format(new Date(u.last_login_at), 'yyyy-MM-dd HH:mm:ss') : 'Never',
      u.analytics?.page_views?.toString() || '0',
      u.analytics?.referrer || 'Direct',
      format(new Date(u.created_at), 'yyyy-MM-dd HH:mm:ss'),
      u.user_id,
    ]);

    // Convert to CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `user-analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportDetailedAnalyticsToCSV = () => {
    const headers = [
      'Email',
      'User ID',
      'Subscription Tier',
      'Account Created',
      // Payment Information
      'Total Paid',
      'Total Payments',
      'Last Payment Date',
      'Last Payment Amount',
      'Payment Method',
      // Geographic & Network Information
      'Country',
      'City',
      'Region',
      'IP Address',
      'Timezone',
      // Device & Browser Information
      'Device Type',
      'Browser',
      'Operating System',
      'User Agent',
      // Activity & Engagement
      'Login Count',
      'Last Login',
      'Page Views',
      'Last Activity',
      'Referrer',
      'Landing Page',
      'Tracked Persons Count',
    ];

    const rows = users.map(u => [
      u.email || 'N/A',
      u.user_id,
      u.subscription_tier,
      format(new Date(u.created_at), 'yyyy-MM-dd HH:mm:ss'),
      // Payment Information
      u.payment_info?.total_amount.toFixed(2) || '0.00',
      u.payment_info?.total_payments.toString() || '0',
      u.payment_info?.last_payment_date 
        ? format(new Date(u.payment_info.last_payment_date), 'yyyy-MM-dd HH:mm:ss') 
        : 'N/A',
      u.payment_info?.last_payment_amount?.toFixed(2) || 'N/A',
      u.payment_info?.payment_method || 'N/A',
      // Geographic & Network Information
      u.analytics?.country || u.last_country || 'N/A',
      u.analytics?.city || 'N/A',
      u.analytics?.region || 'N/A',
      u.analytics?.ip_address || u.last_ip_address || 'N/A',
      u.analytics?.timezone || 'N/A',
      // Device & Browser Information
      u.analytics?.device_type || u.last_device_type || 'N/A',
      u.analytics?.browser || 'N/A',
      u.analytics?.os || 'N/A',
      u.analytics?.user_agent || 'N/A',
      // Activity & Engagement
      u.login_count?.toString() || '0',
      u.last_login_at 
        ? format(new Date(u.last_login_at), 'yyyy-MM-dd HH:mm:ss') 
        : 'Never',
      u.analytics?.page_views?.toString() || '0',
      u.analytics?.last_activity 
        ? format(new Date(u.analytics.last_activity), 'yyyy-MM-dd HH:mm:ss') 
        : 'N/A',
      u.analytics?.referrer || 'Direct',
      u.analytics?.landing_page || 'N/A',
      u.tracked_persons_count?.toString() || '0',
    ]);

    // Convert to CSV with proper escaping
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `detailed-user-analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPaymentsToCSV = () => {
    const headers = ['Date', 'Email', 'Subscription Tier', 'Amount', 'Currency', 'Receipt Number', 'Stripe Session ID', 'Status'];
    const rows = payments.map(p => [
      format(new Date(p.created_at), 'yyyy-MM-dd HH:mm:ss'),
      p.user_email || 'N/A',
      p.subscription_tier,
      p.amount.toString(),
      p.currency,
      p.receipt_number,
      p.stripe_checkout_session_id || 'N/A',
      p.status,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `payments_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Calculate totals
  const totalRevenue = payments.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);
  const totalSubscribers = new Set(payments.map(p => p.user_id)).size;
  const thisWeekRevenue = weeklyStats.length > 0 ? weeklyStats[0].totalRevenue : 0;
  const thisWeekSubscribers = weeklyStats.length > 0 ? weeklyStats[0].subscriberCount : 0;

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
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage users and view payment statistics
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => { fetchUsers(); fetchPayments(); }} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Payment Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="glass">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold">${totalRevenue.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Subscribers</p>
                  <p className="text-2xl font-bold">{totalSubscribers}</p>
                </div>
                <Users className="h-8 w-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Week Revenue</p>
                  <p className="text-2xl font-bold">${thisWeekRevenue.toFixed(2)}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Week Subscribers</p>
                  <p className="text-2xl font-bold">{thisWeekSubscribers}</p>
                </div>
                <Calendar className="h-8 w-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="users" className="space-y-4">
          <TabsList>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="analytics">Payment Analytics</TabsTrigger>
            <TabsTrigger value="weekly">Weekly Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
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
                <CardTitle>User Statistics</CardTitle>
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

            <Card className="glass">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Users ({users.length})</CardTitle>
                  {users.length > 0 && (
                    <Button onClick={exportToCSV} variant="outline" size="sm" className="gap-2">
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                  )}
                </div>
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
                      <th className="text-left p-3 text-sm font-semibold">Tracked</th>
                      <th className="text-left p-3 text-sm font-semibold">Location</th>
                      <th className="text-left p-3 text-sm font-semibold">Device</th>
                      <th className="text-left p-3 text-sm font-semibold">IP Address</th>
                      <th className="text-left p-3 text-sm font-semibold">Payments</th>
                      <th className="text-left p-3 text-sm font-semibold">Last Login</th>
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
                        <td className="p-3 text-sm">
                          {userProfile.analytics?.country || userProfile.last_country || (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                          {userProfile.analytics?.city && (
                            <span className="text-xs text-muted-foreground block">
                              {userProfile.analytics.city}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-sm">
                          <div className="text-xs">
                            <div>{userProfile.analytics?.device_type || userProfile.last_device_type || 'Unknown'}</div>
                            {userProfile.analytics?.browser && (
                              <div className="text-muted-foreground">{userProfile.analytics.browser}</div>
                            )}
                            {userProfile.analytics?.os && (
                              <div className="text-muted-foreground">{userProfile.analytics.os}</div>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-sm font-mono text-xs">
                          {userProfile.analytics?.ip_address || userProfile.last_ip_address || (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </td>
                        <td className="p-3 text-sm">
                          {userProfile.payment_info ? (
                            <div className="text-xs">
                              <div className="font-semibold">${userProfile.payment_info.total_amount.toFixed(2)}</div>
                              <div className="text-muted-foreground">{userProfile.payment_info.total_payments} payment{userProfile.payment_info.total_payments !== 1 ? 's' : ''}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">$0.00</span>
                          )}
                        </td>
                        <td className="p-3 text-sm text-muted-foreground">
                          {userProfile.last_login_at ? (
                            format(new Date(userProfile.last_login_at), 'MMM d, yyyy')
                          ) : (
                            <span className="text-muted-foreground">Never</span>
                          )}
                          {userProfile.login_count !== undefined && userProfile.login_count > 0 && (
                            <span className="text-xs block text-muted-foreground">
                              {userProfile.login_count} login{userProfile.login_count !== 1 ? 's' : ''}
                            </span>
                          )}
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

            {/* Expanded User Details Section */}
            <Card className="glass">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Detailed User Analytics & Tracking Data</CardTitle>
                    <p className="text-sm text-muted-foreground mt-2">
                      Comprehensive user information including location, device, payment history, and activity data
                    </p>
                  </div>
                  {users.length > 0 && (
                    <Button onClick={exportDetailedAnalyticsToCSV} variant="outline" size="sm" className="gap-2">
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.map((userProfile) => (
                    <Card key={userProfile.id} className="border">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{userProfile.email || 'No email'}</CardTitle>
                          <span className="px-2 py-1 rounded-full text-xs bg-primary/10 text-primary">
                            {userProfile.subscription_tier}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Payment Information */}
                        {userProfile.payment_info && userProfile.payment_info.total_payments > 0 && (
                          <div className="border-t pt-4">
                            <h4 className="font-semibold mb-2 text-sm">Payment Information</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Total Paid</p>
                                <p className="font-semibold">${userProfile.payment_info.total_amount.toFixed(2)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Payments</p>
                                <p className="font-semibold">{userProfile.payment_info.total_payments}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Last Payment</p>
                                <p className="font-semibold">
                                  {userProfile.payment_info.last_payment_date
                                    ? format(new Date(userProfile.payment_info.last_payment_date), 'MMM d, yyyy')
                                    : 'N/A'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Payment Method</p>
                                <p className="font-semibold">{userProfile.payment_info.payment_method || 'Stripe'}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Location & IP Information */}
                        {(userProfile.analytics || userProfile.last_ip_address || userProfile.last_country) && (
                          <div className="border-t pt-4">
                            <h4 className="font-semibold mb-2 text-sm">Geographic & Network Information</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Country</p>
                                <p className="font-semibold">
                                  {userProfile.analytics?.country || userProfile.last_country || 'N/A'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">City</p>
                                <p className="font-semibold">{userProfile.analytics?.city || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Region</p>
                                <p className="font-semibold">{userProfile.analytics?.region || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">IP Address</p>
                                <p className="font-semibold font-mono text-xs">
                                  {userProfile.analytics?.ip_address || userProfile.last_ip_address || 'N/A'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Timezone</p>
                                <p className="font-semibold">{userProfile.analytics?.timezone || 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Device & Browser Information */}
                        {(userProfile.analytics || userProfile.last_device_type) && (
                          <div className="border-t pt-4">
                            <h4 className="font-semibold mb-2 text-sm">Device & Browser Information</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Device Type</p>
                                <p className="font-semibold">
                                  {userProfile.analytics?.device_type || userProfile.last_device_type || 'Unknown'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Browser</p>
                                <p className="font-semibold">{userProfile.analytics?.browser || 'Unknown'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Operating System</p>
                                <p className="font-semibold">{userProfile.analytics?.os || 'Unknown'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">User Agent</p>
                                <p className="font-semibold font-mono text-xs truncate max-w-xs">
                                  {userProfile.analytics?.user_agent || 'N/A'}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Activity Information */}
                        <div className="border-t pt-4">
                          <h4 className="font-semibold mb-2 text-sm">Activity & Engagement</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Login Count</p>
                              <p className="font-semibold">{userProfile.login_count || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Last Login</p>
                              <p className="font-semibold">
                                {userProfile.last_login_at
                                  ? format(new Date(userProfile.last_login_at), 'MMM d, yyyy HH:mm')
                                  : 'Never'}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Page Views</p>
                              <p className="font-semibold">{userProfile.analytics?.page_views || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Last Activity</p>
                              <p className="font-semibold">
                                {userProfile.analytics?.last_activity
                                  ? format(new Date(userProfile.analytics.last_activity), 'MMM d, yyyy HH:mm')
                                  : 'N/A'}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Referrer</p>
                              <p className="font-semibold text-xs truncate max-w-xs">
                                {userProfile.analytics?.referrer || 'Direct'}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Landing Page</p>
                              <p className="font-semibold text-xs truncate max-w-xs">
                                {userProfile.analytics?.landing_page || 'N/A'}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Tracked Persons</p>
                              <p className="font-semibold">{userProfile.tracked_persons_count || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Account Created</p>
                              <p className="font-semibold">
                                {format(new Date(userProfile.created_at), 'MMM d, yyyy')}
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments" className="space-y-6">
            <Card className="glass">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Payment Transactions ({payments.length})</CardTitle>
                  {payments.length > 0 && (
                    <Button onClick={exportPaymentsToCSV} variant="outline" size="sm" className="gap-2">
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {paymentsLoading ? (
                  <Skeleton className="h-96" />
                ) : payments.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No payment transactions found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left p-3 text-sm font-semibold">Date</th>
                          <th className="text-left p-3 text-sm font-semibold">Email</th>
                          <th className="text-left p-3 text-sm font-semibold">Tier</th>
                          <th className="text-left p-3 text-sm font-semibold">Amount</th>
                          <th className="text-left p-3 text-sm font-semibold">Receipt</th>
                          <th className="text-left p-3 text-sm font-semibold">Stripe Session ID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr key={payment.id} className="border-b border-border/50 hover:bg-muted/50">
                            <td className="p-3 text-sm text-muted-foreground">
                              {format(new Date(payment.created_at), 'MMM d, yyyy HH:mm')}
                            </td>
                            <td className="p-3 text-sm">
                              {payment.user_email || <span className="text-muted-foreground">N/A</span>}
                            </td>
                            <td className="p-3 text-sm">
                              <span className="px-2 py-1 rounded-full text-xs bg-green-500/10 text-green-500">
                                {payment.subscription_tier === 'premium_10' ? 'Standard' : payment.subscription_tier === 'forever' ? 'Forever' : 'Plus'}
                              </span>
                            </td>
                            <td className="p-3 text-sm font-semibold">
                              ${parseFloat(payment.amount.toString()).toFixed(2)} {payment.currency}
                            </td>
                            <td className="p-3 text-sm font-mono text-xs text-muted-foreground">
                              {payment.receipt_number}
                            </td>
                            <td className="p-3 text-sm font-mono text-xs text-muted-foreground">
                              {payment.stripe_checkout_session_id ? payment.stripe_checkout_session_id.substring(0, 20) + '...' : 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <PaymentAnalytics />
          </TabsContent>

          <TabsContent value="weekly" className="space-y-6">
            {(error && (error.includes('could not find') || error.includes('does not exist'))) && (
              <Card className="glass border-destructive">
                <CardContent className="pt-6">
                  <div className="text-destructive">
                    <p className="font-semibold">Database Migration Required</p>
                    <p className="text-sm mt-1">
                      The <code className="bg-muted px-1 rounded">payment_transactions</code> table does not exist in your database.
                    </p>
                    <div className="mt-4 p-4 bg-muted rounded-md">
                      <p className="text-sm font-semibold mb-2">To fix this, run the database migration:</p>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Open your Supabase Dashboard</li>
                        <li>Go to SQL Editor</li>
                        <li>Run the migration file: <code className="bg-background px-1 rounded">supabase/migrations/20250120000000_create_payment_system.sql</code></li>
                        <li>Or use Supabase CLI: <code className="bg-background px-1 rounded">supabase migration up</code></li>
                      </ol>
                      <p className="text-xs mt-3 text-muted-foreground">
                        See <code className="bg-background px-1 rounded">MIGRATION_FIX_INSTRUCTIONS.md</code> for detailed instructions.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Weekly Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                {paymentsLoading ? (
                  <Skeleton className="h-96" />
                ) : weeklyStats.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No weekly statistics available</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left p-3 text-sm font-semibold">Week</th>
                          <th className="text-left p-3 text-sm font-semibold">Revenue</th>
                          <th className="text-left p-3 text-sm font-semibold">Subscribers</th>
                          <th className="text-left p-3 text-sm font-semibold">Transactions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyStats.map((stat, index) => (
                          <tr key={index} className="border-b border-border/50 hover:bg-muted/50">
                            <td className="p-3 text-sm">
                              {format(stat.weekStart, 'MMM d')} - {format(stat.weekEnd, 'MMM d, yyyy')}
                            </td>
                            <td className="p-3 text-sm font-semibold">
                              ${stat.totalRevenue.toFixed(2)}
                            </td>
                            <td className="p-3 text-sm">
                              {stat.subscriberCount}
                            </td>
                            <td className="p-3 text-sm text-muted-foreground">
                              {stat.transactionCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

