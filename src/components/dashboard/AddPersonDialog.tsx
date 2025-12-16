import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { useAuth } from '@/hooks/useAuth';
import { getSubscriptionLimit } from '@/lib/cycle-utils';
import { UpgradeDialog } from './UpgradeDialog';
import { getNextTier } from '@/lib/cycle-utils';
import { addPersonSchema } from '@/lib/validation';
import { sanitizeInput } from '@/lib/sanitize';

interface AddPersonDialogProps {
  disabled?: boolean;
  onUpgradeRequest?: () => void;
}

export function AddPersonDialog({ disabled, onUpgradeRequest }: AddPersonDialogProps) {
  const [open, setOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [name, setName] = useState('');
  const [lastPeriodDate, setLastPeriodDate] = useState('');
  const [cycleLength, setCycleLength] = useState('28');
  const [periodLength, setPeriodLength] = useState('5');
  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    name?: string;
    last_period_date?: string;
    cycle_length?: string;
    period_length?: string;
  }>({});
  
  const { addPerson, persons } = useTrackedPersons();
  const { profile } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    // Parse numeric values
    const cycleLengthNum = cycleLength ? parseInt(cycleLength) : 28;
    const periodLengthNum = periodLength ? parseInt(periodLength) : 5;

    // Validate with Zod schema
    const result = addPersonSchema.safeParse({
      name,
      last_period_date: lastPeriodDate,
      cycle_length: cycleLengthNum,
      period_length: periodLengthNum,
      birth_year: null,
      notes: null,
    });

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      setValidationErrors({
        name: errors.name?.[0],
        last_period_date: errors.last_period_date?.[0],
        cycle_length: errors.cycle_length?.[0],
        period_length: errors.period_length?.[0],
      });
      return;
    }

    const currentTier = profile?.subscription_tier || 'free';
    const limit = getSubscriptionLimit(currentTier);
    
    // Check if user is at their limit
    if (persons.length >= limit) {
      setOpen(false);
      setUpgradeOpen(true);
      if (onUpgradeRequest) {
        onUpgradeRequest();
      }
      return;
    }

    setLoading(true);
    const { error } = await addPerson({
      name: sanitizeInput(result.data.name),
      last_period_date: result.data.last_period_date,
      cycle_length: result.data.cycle_length,
      period_length: result.data.period_length,
      birth_year: result.data.birth_year ?? null,
      notes: result.data.notes ? sanitizeInput(result.data.notes) : null,
    });

    if (!error) {
      setOpen(false);
      setName('');
      setLastPeriodDate('');
      setCycleLength('28');
      setPeriodLength('5');
      setValidationErrors({});
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={disabled} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Person
        </Button>
      </DialogTrigger>
      <DialogContent className="glass">
        <DialogHeader>
          <DialogTitle>Add Someone to Track</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="Her name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setValidationErrors(prev => ({ ...prev, name: undefined }));
              }}
              aria-invalid={!!validationErrors.name}
              aria-describedby={validationErrors.name ? 'name-error' : undefined}
              required
            />
            {validationErrors.name && (
              <p id="name-error" className="text-xs text-destructive" role="alert">
                {validationErrors.name}
              </p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lastPeriod">Last period started on (Day 1)</Label>
            <Input
              id="lastPeriod"
              type="date"
              value={lastPeriodDate}
              onChange={(e) => {
                setLastPeriodDate(e.target.value);
                setValidationErrors(prev => ({ ...prev, last_period_date: undefined }));
              }}
              aria-invalid={!!validationErrors.last_period_date}
              aria-describedby={validationErrors.last_period_date ? 'lastPeriod-error' : undefined}
              required
            />
            {validationErrors.last_period_date && (
              <p id="lastPeriod-error" className="text-xs text-destructive" role="alert">
                {validationErrors.last_period_date}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cycleLength">Cycle Length (days)</Label>
              <Input
                id="cycleLength"
                type="number"
                min="21"
                max="35"
                value={cycleLength}
                onChange={(e) => {
                  setCycleLength(e.target.value);
                  setValidationErrors(prev => ({ ...prev, cycle_length: undefined }));
                }}
                aria-invalid={!!validationErrors.cycle_length}
                aria-describedby={validationErrors.cycle_length ? 'cycleLength-error' : undefined}
              />
              {validationErrors.cycle_length && (
                <p id="cycleLength-error" className="text-xs text-destructive" role="alert">
                  {validationErrors.cycle_length}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="periodLength">Period Length (days)</Label>
              <Input
                id="periodLength"
                type="number"
                min="1"
                max="14"
                value={periodLength}
                onChange={(e) => {
                  setPeriodLength(e.target.value);
                  setValidationErrors(prev => ({ ...prev, period_length: undefined }));
                }}
                aria-invalid={!!validationErrors.period_length}
                aria-describedby={validationErrors.period_length ? 'periodLength-error' : undefined}
              />
              {validationErrors.period_length && (
                <p id="periodLength-error" className="text-xs text-destructive" role="alert">
                  {validationErrors.period_length}
                </p>
              )}
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loading}
            aria-label="Add person to tracking"
          >
            {loading ? 'Adding...' : 'Add Person'}
          </Button>
        </form>
      </DialogContent>
      
      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        currentTier={profile?.subscription_tier || 'free'}
        suggestedTier={getNextTier(profile?.subscription_tier || 'free', persons.length) || 'premium_10'}
      />
    </Dialog>
  );
}
