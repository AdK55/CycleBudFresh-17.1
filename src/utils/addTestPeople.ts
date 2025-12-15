import { supabase } from '@/integrations/supabase/client';

/**
 * Utility function to add 6 test people named Susan Liby 1-6
 * All with last period date of December 1, 2025
 */
export async function addTestPeople() {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session?.user) {
    throw new Error('You must be logged in to add test people');
  }

  const testPeople = [
    { name: 'Susan Liby 1', lastPeriodDate: '2025-12-01' },
    { name: 'Susan Liby 2', lastPeriodDate: '2025-12-01' },
    { name: 'Susan Liby 3', lastPeriodDate: '2025-12-01' },
    { name: 'Susan Liby 4', lastPeriodDate: '2025-12-01' },
    { name: 'Susan Liby 5', lastPeriodDate: '2025-12-01' },
    { name: 'Susan Liby 6', lastPeriodDate: '2025-12-01' },
  ];

  const results = [];
  
  for (const person of testPeople) {
    const { data, error } = await supabase
      .from('tracked_persons')
      .insert({
        name: person.name,
        last_period_date: person.lastPeriodDate,
        cycle_length: 28,
        period_length: 5,
        birth_year: null,
        notes: null,
        user_id: session.user.id,
      })
      .select()
      .single();

    results.push({
      name: person.name,
      success: !error,
      error: error?.message,
      data,
    });
  }

  return results;
}

