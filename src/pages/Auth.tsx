import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { authSchema, calculatePasswordStrength, getPasswordStrengthLabel } from '@/lib/validation';
import { Progress } from '@/components/ui/progress';

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Navigate when user becomes authenticated
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  if (user) {
    return null;
  }

  const passwordStrength = isSignUp ? calculatePasswordStrength(password) : 0;
  const passwordStrengthInfo = isSignUp && password ? getPasswordStrengthLabel(passwordStrength) : null;

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailError('');
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setPasswordError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');

    // Validate form
    const result = authSchema.safeParse({ email, password });
    
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      if (errors.email) setEmailError(errors.email[0]);
      if (errors.password) setPasswordError(errors.password[0]);
      return;
    }

    setLoading(true);

    if (isSignUp) {
      const { error, requiresEmailConfirmation } = await signUp(email, password);
      
      if (error) {
        toast({
          variant: 'destructive',
          title: 'Sign up failed',
          description: error.message,
        });
        setLoading(false);
      } else if (requiresEmailConfirmation) {
        // Email confirmation required
        toast({
          title: 'Account created!',
          description: 'Please check your email to confirm your account, then sign in.',
        });
        // Switch to sign in mode
        setIsSignUp(false);
        setEmail('');
        setPassword('');
        setLoading(false);
      } else {
        // User is immediately authenticated - useEffect will handle navigation
        toast({ 
          title: 'Account created!',
          description: 'Redirecting to your dashboard...'
        });
        setLoading(false);
      }
    } else {
      const { error } = await signIn(email, password);
      
      if (error) {
        toast({
          variant: 'destructive',
          title: 'Sign in failed',
          description: error.message,
        });
        setLoading(false);
      } else {
        toast({ title: 'Welcome back!' });
        // Navigation will happen via useEffect when user state updates
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-secondary/30">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <span className="text-3xl">🌙</span>
          </div>
          <CardTitle className="text-2xl gradient-text">CycleBud</CardTitle>
          <CardDescription>{isSignUp ? 'Create your account' : 'Welcome back'}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                value={email} 
                onChange={(e) => handleEmailChange(e.target.value)}
                aria-invalid={!!emailError}
                aria-describedby={emailError ? 'email-error' : undefined}
                required 
              />
              {emailError && (
                <p id="email-error" className="text-sm text-destructive" role="alert">
                  {emailError}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                value={password} 
                onChange={(e) => handlePasswordChange(e.target.value)}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? 'password-error' : undefined}
                required 
                minLength={isSignUp ? 8 : 6}
              />
              {passwordError && (
                <p id="password-error" className="text-sm text-destructive" role="alert">
                  {passwordError}
                </p>
              )}
              {isSignUp && password && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={passwordStrengthInfo?.color || 'text-muted-foreground'}>
                      Password strength: {passwordStrengthInfo?.label || 'Weak'}
                    </span>
                    <span className="text-muted-foreground">{passwordStrength}/4</span>
                  </div>
                  <Progress value={(passwordStrength / 4) * 100} className="h-1.5" />
                  {passwordStrength < 2 && (
                    <p className="text-xs text-muted-foreground">
                      Use 8+ characters with uppercase, lowercase, number, and special character
                    </p>
                  )}
                </div>
              )}
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading}
              aria-label={isSignUp ? 'Sign up' : 'Sign in'}
            >
              {loading ? 'Loading...' : isSignUp ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-4">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button 
              onClick={() => setIsSignUp(!isSignUp)} 
              className="text-primary hover:underline"
              aria-label={isSignUp ? 'Switch to sign in form' : 'Switch to sign up form'}
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
