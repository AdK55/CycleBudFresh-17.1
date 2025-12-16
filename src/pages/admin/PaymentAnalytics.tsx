import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, Users, TrendingUp, AlertCircle, CreditCard } from 'lucide-react';

interface PaymentStats {
  totalRevenue: number;
  monthlyRecurringRevenue: number;
  activeSubscriptions: number;
  failedPayments: number;
  conversionRate: number;
  averageRevenuePerUser: number;
}

export function PaymentAnalytics() {
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      // Get payment transactions
      const { data: transactions, error: txError } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('status', 'completed');

      if (txError) throw txError;

      // Get active subscriptions
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('subscription_tier, subscription_status')
        .in('subscription_tier', ['premium_10', 'premium_100']);

      if (profileError) throw profileError;

      // Get failed payments
      const { data: failed, error: failedError } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('status', 'failed');

      if (failedError) throw failedError;

      // Calculate stats
      const totalRevenue = transactions?.reduce((sum, tx) => sum + (tx.amount || 0), 0) || 0;
      const activeSubscriptions = profiles?.filter(p => 
        p.subscription_status === 'active' || !p.subscription_status
      ).length || 0;
      
      // Calculate MRR (Monthly Recurring Revenue)
      const mrr = profiles?.reduce((sum, p) => {
        if (p.subscription_tier === 'premium_10') return sum + 1;
        if (p.subscription_tier === 'premium_100') return sum + 5;
        return sum;
      }, 0) || 0;

      const failedPayments = failed?.length || 0;
      const totalAttempts = (transactions?.length || 0) + failedPayments;
      const conversionRate = totalAttempts > 0 
        ? ((transactions?.length || 0) / totalAttempts) * 100 
        : 0;
      
      const averageRevenuePerUser = activeSubscriptions > 0 
        ? mrr / activeSubscriptions 
        : 0;

      setStats({
        totalRevenue,
        monthlyRecurringRevenue: mrr,
        activeSubscriptions,
        failedPayments,
        conversionRate,
        averageRevenuePerUser,
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  if (!stats) {
    return <div>No analytics data available</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Payment Analytics</h2>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Recurring Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.monthlyRecurringRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Active subscriptions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeSubscriptions}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Payments</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.failedPayments}</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Payment success rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ARPU</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.averageRevenuePerUser.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Average revenue per user</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

