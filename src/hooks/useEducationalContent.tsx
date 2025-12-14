import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DailyInsight, PhaseContent, LifeStageContent, FaqContent } from '@/types/database';

export function useDailyInsights() {
  const [insights, setInsights] = useState<DailyInsight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('daily_insights')
        .select('*')
        .order('cycle_day', { ascending: true });

      if (!error && data) {
        setInsights(data as DailyInsight[]);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  const getInsightForDay = (day: number) => {
    return insights.find(i => i.cycle_day === day);
  };

  return { insights, loading, getInsightForDay };
}

export function usePhaseContent() {
  const [phases, setPhases] = useState<PhaseContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('phase_content')
        .select('*');

      if (!error && data) {
        setPhases(data as PhaseContent[]);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  const getPhaseContent = (phase: string) => {
    return phases.find(p => p.phase === phase);
  };

  return { phases, loading, getPhaseContent };
}

export function useLifeStages() {
  const [stages, setStages] = useState<LifeStageContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('life_stages_content')
        .select('*');

      if (!error && data) {
        setStages(data as LifeStageContent[]);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  return { stages, loading };
}

export function useFaqContent() {
  const [faqs, setFaqs] = useState<FaqContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('faq_content')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!error && data) {
        setFaqs(data as FaqContent[]);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  return { faqs, loading };
}
