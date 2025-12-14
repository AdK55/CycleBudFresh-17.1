import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';

interface AddPersonDialogProps {
  disabled?: boolean;
}

export function AddPersonDialog({ disabled }: AddPersonDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [lastPeriodDate, setLastPeriodDate] = useState('');
  const [cycleLength, setCycleLength] = useState('28');
  const [periodLength, setPeriodLength] = useState('5');
  const [loading, setLoading] = useState(false);
  
  const { addPerson } = useTrackedPersons();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !lastPeriodDate) return;

    setLoading(true);
    const { error } = await addPerson({
      name,
      last_period_date: lastPeriodDate,
      cycle_length: parseInt(cycleLength) || 28,
      period_length: parseInt(periodLength) || 5,
      birth_year: null,
      notes: null,
    });

    if (!error) {
      setOpen(false);
      setName('');
      setLastPeriodDate('');
      setCycleLength('28');
      setPeriodLength('5');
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
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="Her name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lastPeriod">Last Period Start Date</Label>
            <Input
              id="lastPeriod"
              type="date"
              value={lastPeriodDate}
              onChange={(e) => setLastPeriodDate(e.target.value)}
              required
            />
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
                onChange={(e) => setCycleLength(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="periodLength">Period Length (days)</Label>
              <Input
                id="periodLength"
                type="number"
                min="2"
                max="8"
                value={periodLength}
                onChange={(e) => setPeriodLength(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Adding...' : 'Add Person'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
