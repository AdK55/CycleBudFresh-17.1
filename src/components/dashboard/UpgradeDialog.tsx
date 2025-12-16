import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/lib/cycle-utils';
import { Check, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentTier: string;
  suggestedTier: SubscriptionTier;
}

export function UpgradeDialog({ open, onOpenChange, currentTier, suggestedTier }: UpgradeDialogProps) {
  const navigate = useNavigate();
  
  // If user is on Standard (premium_10), only show Plus and Forever plans
  const showOnlyPlus = currentTier === 'premium_10' || currentTier === 'premium_3';
  const tiers: SubscriptionTier[] = showOnlyPlus 
    ? ['premium_30', 'forever'] 
    : ['free', 'premium_10', 'premium_30', 'forever'];

  const handleUpgrade = (tier: SubscriptionTier) => {
    console.log('Upgrade button clicked for tier:', tier);
    // Close dialog first
    onOpenChange(false);
    // Use setTimeout to ensure dialog closes before navigation
    setTimeout(() => {
      console.log('Navigating to payment page with tier:', tier);
      navigate(`/payment?tier=${tier}`);
    }, 100);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Upgrade Your Plan
          </DialogTitle>
          <DialogDescription>
            {showOnlyPlus 
              ? 'Upgrade to track more people' 
              : 'Track more people in your life with a premium plan'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-4">
          {tiers.map((tier) => {
            const info = SUBSCRIPTION_TIERS[tier];
            const isCurrentTier = currentTier === tier;
            const isSuggested = tier === suggestedTier;
            
            return (
              <div
                key={tier}
                className={`relative p-4 rounded-xl border transition-all ${
                  isSuggested
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                    : isCurrentTier
                    ? 'border-muted bg-muted/30'
                    : 'border-border bg-card/50 hover:bg-card/80'
                }`}
              >
                {isSuggested && (
                  <span className="absolute -top-2 left-4 px-2 py-0.5 text-xs font-medium bg-primary text-primary-foreground rounded-full">
                    Recommended
                  </span>
                )}
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      {info.name}
                      {isCurrentTier && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                          Current
                        </span>
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">{info.description}</p>
                  </div>
                  
                  <div className="text-right">
                    <span className="text-2xl font-bold">${info.price}</span>
                    {info.price > 0 && !info.isOneTime && <span className="text-sm text-muted-foreground">/mo</span>}
                    {info.isOneTime && <span className="text-sm text-muted-foreground"> one-time</span>}
                  </div>
                </div>

                {!isCurrentTier && tier !== 'free' && (
                  <Button
                    type="button"
                    className={`w-full mt-3 ${
                      tier === 'premium_30' 
                        ? '!bg-primary !text-primary-foreground hover:!bg-primary/90' 
                        : ''
                    }`}
                    variant={isSuggested || showOnlyPlus || tier === 'forever' || tier === 'premium_30' ? 'default' : 'outline'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleUpgrade(tier);
                    }}
                    size="lg"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    {tier === 'forever' 
                      ? 'Buy the app' 
                      : isSuggested || showOnlyPlus 
                        ? `Yeah, upgrade to ${info.name}!` 
                        : `Upgrade to ${info.name}`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-center text-muted-foreground mt-4">
          Secure payments • Web: Stripe • Mobile: App Store/Play Store
        </p>
      </DialogContent>
    </Dialog>
  );
}