import { useState } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { useDailyInsights } from '@/hooks/useEducationalContent';
import { AppLayout } from '@/components/layout/AppLayout';
import { CycleArc } from '@/components/cycle/CycleArc';
import { HormoneChart } from '@/components/cycle/HormoneChart';
import { DayInsightCard } from '@/components/cycle/DayInsightCard';
import { calculateCycleInfo, formatDate, getSubscriptionLimit } from '@/lib/cycle-utils';
import { editPersonSchema } from '@/lib/validation';
import { checkForNewCycle } from '@/lib/notification-utils';
import { TrackedPerson } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Trash2, Home, Edit, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { UpgradeDialog } from '@/components/dashboard/UpgradeDialog';
import { SUBSCRIPTION_TIERS, getNextTier } from '@/lib/cycle-utils';

export default function PersonDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading, updatePerson, deletePerson } = useTrackedPersons();
  const { getInsightForDay, loading: insightsLoading } = useDailyInsights();
  const { toast } = useToast();
  const [isEditingLastPeriod, setIsEditingLastPeriod] = useState(false);
  const [editedLastPeriod, setEditedLastPeriod] = useState('');
  const [originalLastPeriod, setOriginalLastPeriod] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editedPeriodLength, setEditedPeriodLength] = useState<string>('5');
  const [editedCycleLength, setEditedCycleLength] = useState<string>('28');
  const [editedLastPeriodDate, setEditedLastPeriodDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    last_period_date?: string;
    cycle_length?: string;
    period_length?: string;
  }>({});
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const person = persons.find(p => p.id === id);
  
  if (personsLoading) {
    return (
      <AppLayout>
        <div className="p-6 max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-80" />
        </div>
      </AppLayout>
    );
  }

  if (!person) {
    return <Navigate to="/dashboard" replace />;
  }

  // Check if user has access to this person based on subscription tier
  const currentTier = profile?.subscription_tier || 'free';
  const limit = getSubscriptionLimit(currentTier);
  const personIndex = persons.findIndex(p => p.id === id);
  
  // If person is beyond the subscription limit, redirect to dashboard
  if (personIndex >= limit) {
    toast({
      variant: 'destructive',
      title: 'Access Restricted',
      description: 'This person is locked. Please upgrade your subscription to view details.',
    });
    return <Navigate to="/dashboard" replace />;
  }

  const cycleInfo = calculateCycleInfo(person.last_period_date, person.cycle_length, person.period_length);
  const todayInsight = getInsightForDay(cycleInfo.currentDay);

  const handleEditLastPeriod = () => {
    const dateStr = person.last_period_date.split('T')[0]; // Get YYYY-MM-DD format
    setEditedLastPeriod(dateStr);
    setOriginalLastPeriod(dateStr);
    setIsEditingLastPeriod(true);
  };

  const handleConfirmLastPeriod = async () => {
    if (!editedLastPeriod) return;
    
    const { error, data: updatedPersonData } = await updatePerson(person.id, {
      last_period_date: editedLastPeriod,
    });
    
    if (!error) {
      setIsEditingLastPeriod(false);
      setEditedLastPeriod('');
      setOriginalLastPeriod('');
      
      // Check for new cycle immediately after date update
      // Use the updated person data from the update response
      if (updatedPersonData) {
        const updatedPerson: TrackedPerson = {
          ...person,
          ...updatedPersonData,
          last_period_date: editedLastPeriod,
        };
        // Check if this date change means they're starting a new cycle
        console.log('Checking for new cycle after date update:', updatedPerson);
        checkForNewCycle(updatedPerson).catch((error) => {
          console.error('Error checking for new cycle:', error);
        });
      } else {
        // Fallback: use current person data with updated date
        const updatedPerson: TrackedPerson = {
          ...person,
          last_period_date: editedLastPeriod,
        };
        console.log('Checking for new cycle (fallback):', updatedPerson);
        checkForNewCycle(updatedPerson).catch((error) => {
          console.error('Error checking for new cycle:', error);
        });
      }
    }
  };

  const handleRevertLastPeriod = () => {
    setEditedLastPeriod(originalLastPeriod);
  };

  const handleCancelEdit = () => {
    setIsEditingLastPeriod(false);
    setEditedLastPeriod('');
    setOriginalLastPeriod('');
  };

  const handleSetAsFrontPage = () => {
    if (!person) return;
    
    // Store the front page person ID in localStorage
    localStorage.setItem('frontPagePersonId', person.id);
    
    toast({
      title: 'Front Page Updated',
      description: `${person.name} is now set as your front page.`,
    });
  };

  const handleDeletePerson = async () => {
    if (!person) return;
    
    setIsDeleting(true);
    const { error } = await deletePerson(person.id);
    setIsDeleting(false);
    
    if (!error) {
      // Clear front page preference if this person was set as front page
      const frontPageId = localStorage.getItem('frontPagePersonId');
      if (frontPageId === person.id) {
        localStorage.removeItem('frontPagePersonId');
      }
      navigate('/dashboard');
    }
  };

  const handleOpenEditDialog = () => {
    if (!person) return;
    const dateStr = person.last_period_date.split('T')[0]; // Get YYYY-MM-DD format
    setEditedLastPeriodDate(dateStr);
    setEditedPeriodLength(person.period_length.toString());
    setEditedCycleLength(person.cycle_length.toString());
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!person) return;
    
    // Clear previous errors
    setValidationErrors({});
    
    // Parse and validate input
    const periodLengthNum = editedPeriodLength ? parseInt(editedPeriodLength) : undefined;
    const cycleLengthNum = editedCycleLength ? parseInt(editedCycleLength) : undefined;
    
    // Validate with Zod schema
    const result = editPersonSchema.safeParse({
      last_period_date: editedLastPeriodDate,
      cycle_length: cycleLengthNum,
      period_length: periodLengthNum,
    });
    
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      setValidationErrors({
        last_period_date: errors.last_period_date?.[0],
        cycle_length: errors.cycle_length?.[0],
        period_length: errors.period_length?.[0],
      });
      return;
    }
    
    setIsSaving(true);
    const { error, data: updatedPersonData } = await updatePerson(person.id, {
      last_period_date: result.data.last_period_date,
      period_length: result.data.period_length,
      cycle_length: result.data.cycle_length,
    });
    setIsSaving(false);
    
    if (!error) {
      setEditDialogOpen(false);
      setValidationErrors({});
      toast({
        title: 'Updated',
        description: 'Period information has been updated successfully.',
      });
      
      // Check for new cycle immediately after date update
      // Use the updated person data from the update response
      if (updatedPersonData) {
        const updatedPerson: TrackedPerson = {
          ...person,
          ...updatedPersonData,
          last_period_date: result.data.last_period_date,
          cycle_length: result.data.cycle_length,
          period_length: result.data.period_length,
        };
        // Check if this date change means they're starting a new cycle
        console.log('Checking for new cycle after edit dialog save:', updatedPerson);
        checkForNewCycle(updatedPerson).catch((error) => {
          console.error('Error checking for new cycle:', error);
        });
      } else {
        // Fallback: use current person data with updated values
        const updatedPerson: TrackedPerson = {
          ...person,
          last_period_date: result.data.last_period_date,
          cycle_length: result.data.cycle_length,
          period_length: result.data.period_length,
        };
        console.log('Checking for new cycle (fallback):', updatedPerson);
        checkForNewCycle(updatedPerson).catch((error) => {
          console.error('Error checking for new cycle:', error);
        });
      }
    }
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h1 className="text-2xl font-bold">{person.name}</h1>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Days until next period</p>
              <p className="text-4xl font-bold text-primary">{cycleInfo.daysUntilNextPeriod}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap mt-4">
            <p className="text-muted-foreground">Next period: {formatDate(cycleInfo.nextPeriodDate)}</p>
            {!isEditingLastPeriod ? (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Last Period started on:</span>
                <span className="font-medium">{formatDate(person.last_period_date)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEditLastPeriod}
                  className="h-7 px-2 text-xs"
                  aria-label="Edit last period date"
                >
                  Edit
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-muted-foreground">Last Period: started on:</span>
                <Input
                  type="date"
                  value={editedLastPeriod}
                  onChange={(e) => setEditedLastPeriod(e.target.value)}
                  className="h-8 w-40"
                />
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleConfirmLastPeriod}
                  className="h-7 px-3 text-xs"
                  aria-label="Confirm last period date change"
                >
                  Confirm
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRevertLastPeriod}
                  className="h-7 px-3 text-xs"
                  aria-label="Revert last period date change"
                >
                  Revert
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelEdit}
                  className="h-7 px-3 text-xs"
                  aria-label="Cancel editing last period date"
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="glass">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle>Cycle Overview</CardTitle>
                <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium">Cycle:</span>
                    <span className="text-foreground">{person.cycle_length} days</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium">Period:</span>
                    <span className="text-foreground">{person.period_length} days</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex justify-center">
              <CycleArc 
                cycleInfo={cycleInfo} 
                cycleLength={person.cycle_length} 
                periodLength={person.period_length}
              />
            </CardContent>
          </Card>

          <Card className="glass">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Hormone Levels</CardTitle>
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(10, 70%, 65%)' }} />
                    <span className="text-xs text-muted-foreground">Estrogen</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(260, 50%, 70%)' }} />
                    <span className="text-xs text-muted-foreground">Progesterone</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pb-6">
              <HormoneChart 
                cycleInfo={cycleInfo} 
                cycleLength={person.cycle_length} 
                periodLength={person.period_length}
              />
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Day {cycleInfo.currentDay} Insights</h2>
          {insightsLoading ? (
            <Skeleton className="h-40" />
          ) : todayInsight ? (
            <DayInsightCard insight={todayInsight} />
          ) : (
            <p className="text-muted-foreground">No insights available for this day.</p>
          )}
        </div>

        <div className="flex justify-start gap-2 pt-4">
          <Button
            onClick={handleOpenEditDialog}
            className="gap-2"
            style={{ backgroundColor: 'hsl(45, 100%, 50%)', color: 'hsl(45, 100%, 15%)' }}
            aria-label="Edit period information"
          >
            <Edit className="h-4 w-4" />
            Edit
          </Button>
          <Button
            onClick={handleSetAsFrontPage}
            className="gap-2"
            style={{ backgroundColor: 'hsl(200, 100%, 70%)', color: 'hsl(200, 100%, 20%)' }}
            aria-label={`Set ${person.name} as front page`}
          >
            <Home className="h-4 w-4" />
            Set as Front Page
          </Button>
          <Button
            variant="destructive"
            onClick={() => setDeleteDialogOpen(true)}
            className="gap-2 ml-auto"
            aria-label={`Delete ${person.name} from tracking`}
          >
            <Trash2 className="h-4 w-4" />
            Delete Person
          </Button>
        </div>

        {/* You've reached your limit banner */}
        {persons.length >= limit && (
          <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between gap-6 mt-6">
            <div className="flex-1 min-w-0">
              {persons.length > 10 ? (
                <>
                  <p className="font-medium">You've reached your limit of 10 persons</p>
                  <p className="text-sm text-muted-foreground">
                    Upgrade to Plus for ${SUBSCRIPTION_TIERS.premium_30.price}/mo to track {SUBSCRIPTION_TIERS.premium_30.description}, or buy Forever for ${SUBSCRIPTION_TIERS.forever.price} one-time
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium">You've reached your limit of {limit} {limit === 1 ? 'person' : 'people'}</p>
                  <p className="text-sm text-muted-foreground">
                    {(() => {
                      const nextTier = getNextTier(currentTier, persons.length);
                      return nextTier ? (
                        <>
                          Upgrade to {SUBSCRIPTION_TIERS[nextTier].name} for ${SUBSCRIPTION_TIERS[nextTier].price}
                          {SUBSCRIPTION_TIERS[nextTier].isOneTime ? ' one-time' : '/mo'} to track {SUBSCRIPTION_TIERS[nextTier].description}
                        </>
                      ) : null;
                    })()}
                  </p>
                </>
              )}
            </div>
            <Button 
              onClick={() => {
                const suggestedTier = persons.length > 10 ? 'premium_30' : (getNextTier(currentTier, persons.length) || 'premium_10');
                setUpgradeOpen(true);
              }} 
              className="gap-2 flex-shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              Upgrade
            </Button>
          </div>
        )}
      </div>

      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        currentTier={currentTier}
        suggestedTier={persons.length > 10 ? 'premium_30' : (getNextTier(currentTier, persons.length) || 'premium_10')}
      />

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="glass">
          <DialogHeader>
            <DialogTitle>Edit Period Information</DialogTitle>
            <DialogDescription>
              Update the last period date, average cycle length, and average period length for {person.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="lastPeriodDate">Last Period Date</Label>
              <Input
                id="lastPeriodDate"
                type="date"
                value={editedLastPeriodDate}
                onChange={(e) => {
                  setEditedLastPeriodDate(e.target.value);
                  setValidationErrors(prev => ({ ...prev, last_period_date: undefined }));
                }}
                aria-invalid={!!validationErrors.last_period_date}
                aria-describedby={validationErrors.last_period_date ? 'lastPeriodDate-error' : undefined}
              />
              {validationErrors.last_period_date && (
                <p id="lastPeriodDate-error" className="text-xs text-destructive" role="alert">
                  {validationErrors.last_period_date}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="cycleLength">Average Cycle Length (days)</Label>
              <Input
                id="cycleLength"
                type="number"
                min="21"
                max="35"
                value={editedCycleLength}
                onChange={(e) => {
                  setEditedCycleLength(e.target.value);
                  setValidationErrors(prev => ({ ...prev, cycle_length: undefined }));
                }}
                aria-invalid={!!validationErrors.cycle_length}
                aria-describedby={validationErrors.cycle_length ? 'cycleLength-error' : undefined}
              />
              {validationErrors.cycle_length ? (
                <p id="cycleLength-error" className="text-xs text-destructive" role="alert">
                  {validationErrors.cycle_length}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  The average number of days in a complete cycle (21-35 days). Normal average is 28 days.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="periodLength">Average Period Length (days)</Label>
              <Input
                id="periodLength"
                type="number"
                min="1"
                max="14"
                value={editedPeriodLength}
                onChange={(e) => {
                  setEditedPeriodLength(e.target.value);
                  setValidationErrors(prev => ({ ...prev, period_length: undefined }));
                }}
                aria-invalid={!!validationErrors.period_length}
                aria-describedby={validationErrors.period_length ? 'periodLength-error' : undefined}
              />
              {validationErrors.period_length ? (
                <p id="periodLength-error" className="text-xs text-destructive" role="alert">
                  {validationErrors.period_length}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  The average number of days your period typically lasts (1-14 days). Normal average is 5 days.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isSaving}
              aria-label="Cancel editing period information"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={
                isSaving || 
                !editedLastPeriodDate || 
                !editedCycleLength || 
                !editedPeriodLength ||
                parseInt(editedCycleLength) < 21 || 
                parseInt(editedCycleLength) > 35 ||
                parseInt(editedPeriodLength) < 1 || 
                parseInt(editedPeriodLength) > 14
              }
              style={{ backgroundColor: 'hsl(45, 100%, 50%)', color: 'hsl(45, 100%, 15%)' }}
              aria-label="Save period information changes"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="glass">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Person</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {person.name}? This action cannot be undone and all tracking data will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePerson}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
