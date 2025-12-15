import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TrackedPerson } from '@/types/database';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

export function useTrackedPersons() {
  const [persons, setPersons] = useState<TrackedPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchPersons = useCallback(async () => {
    if (!user) {
      setPersons([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('tracked_persons')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error fetching tracked persons',
        description: error.message,
      });
    } else {
      setPersons((data as TrackedPerson[]) || []);
    }
    setLoading(false);
  }, [user, toast]);

  useEffect(() => {
    fetchPersons();
  }, [fetchPersons]);

  const addPerson = async (person: Omit<TrackedPerson, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { data, error } = await supabase
      .from('tracked_persons')
      .insert({
        ...person,
        user_id: user.id,
      })
      .select()
      .single();

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error adding person',
        description: error.message,
      });
      return { error };
    }

    setPersons(prev => [data as TrackedPerson, ...prev]);
    toast({
      title: 'Person added!',
      description: `${person.name} is now being tracked.`,
    });
    return { error: null };
  };

  const updatePerson = async (id: string, updates: Partial<TrackedPerson>) => {
    const { data, error } = await supabase
      .from('tracked_persons')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error updating person',
        description: error.message,
      });
      return { error, data: null };
    }

    setPersons(prev => prev.map(p => p.id === id ? data as TrackedPerson : p));
    toast({
      title: 'Updated!',
      description: 'Changes saved successfully.',
    });
    return { error: null, data: data as TrackedPerson };
  };

  const deletePerson = async (id: string) => {
    const { error } = await supabase
      .from('tracked_persons')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error deleting person',
        description: error.message,
      });
      return { error };
    }

    setPersons(prev => prev.filter(p => p.id !== id));
    toast({
      title: 'Removed',
      description: 'Person has been removed from tracking.',
    });
    return { error: null };
  };

  return {
    persons,
    loading,
    addPerson,
    updatePerson,
    deletePerson,
    refetch: fetchPersons,
  };
}
