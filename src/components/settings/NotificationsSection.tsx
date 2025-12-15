import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useNotifications } from '@/hooks/useNotifications';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { Bell, Check, Trash2, X, BellOff } from 'lucide-react';
import { formatDate } from '@/lib/cycle-utils';
import { Skeleton } from '@/components/ui/skeleton';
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
import { useState, useEffect, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Smartphone } from 'lucide-react';

const NOTIFICATIONS_ENABLED_KEY = 'notifications_enabled';
const PERSON_NOTIFICATIONS_KEY = 'person_notifications';

export function NotificationsSection() {
  const { notifications, loading, unreadCount, markAsRead, markAllAsRead, deleteNotification, refetch } = useNotifications();
  const { persons, loading: personsLoading } = useTrackedPersons();
  const { permission: pushPermission, isSupported: pushSupported, requestPermission: requestPushPermission } = usePushNotifications();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState<string | null>(null);
  const [personNotifications, setPersonNotifications] = useState<Record<string, boolean>>({});

  // Listen for notification creation events and refetch
  useEffect(() => {
    const handleNotificationCreated = () => {
      console.log('Notification created event received, refetching...');
      refetch();
    };

    window.addEventListener('notification-created', handleNotificationCreated);
    return () => {
      window.removeEventListener('notification-created', handleNotificationCreated);
    };
  }, [refetch]);

  // Load person notification preferences from localStorage
  useEffect(() => {
    const savedPreferences = localStorage.getItem(PERSON_NOTIFICATIONS_KEY);
    if (savedPreferences) {
      try {
        setPersonNotifications(JSON.parse(savedPreferences));
      } catch (e) {
        console.error('Error loading person notification preferences:', e);
      }
    }
  }, []);

  // Initialize person notifications (default to enabled)
  useEffect(() => {
    if (persons.length > 0) {
      const currentPrefs = { ...personNotifications };
      let updated = false;
      
      persons.forEach(person => {
        if (currentPrefs[person.id] === undefined) {
          currentPrefs[person.id] = true; // Default to enabled
          updated = true;
        }
      });

      if (updated) {
        setPersonNotifications(currentPrefs);
        localStorage.setItem(PERSON_NOTIFICATIONS_KEY, JSON.stringify(currentPrefs));
      }
    }
  }, [persons]);

  // Check if all notifications are enabled
  const allNotificationsEnabled = useMemo(() => {
    if (persons.length === 0) return false;
    return persons.every(person => personNotifications[person.id] !== false);
  }, [persons, personNotifications]);

  const handleTogglePersonNotification = (personId: string, enabled: boolean) => {
    const newPrefs = { ...personNotifications, [personId]: enabled };
    setPersonNotifications(newPrefs);
    localStorage.setItem(PERSON_NOTIFICATIONS_KEY, JSON.stringify(newPrefs));
  };

  const handleToggleAllNotifications = () => {
    const newValue = !allNotificationsEnabled;
    const newPrefs: Record<string, boolean> = {};
    
    persons.forEach(person => {
      newPrefs[person.id] = newValue;
    });

    setPersonNotifications(newPrefs);
    localStorage.setItem(PERSON_NOTIFICATIONS_KEY, JSON.stringify(newPrefs));
  };

  const handleDeleteClick = (id: string) => {
    setNotificationToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (notificationToDelete) {
      deleteNotification(notificationToDelete);
      setNotificationToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  if (loading) {
    return (
      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="glass">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {unreadCount} new
                </Badge>
              )}
            </CardTitle>
            {notifications.length > 0 && unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                className="gap-2"
              >
                <Check className="h-4 w-4" />
                Mark all as read
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No notifications yet</p>
              <p className="text-sm mt-2">You'll be notified when someone starts a new cycle</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 rounded-lg border ${
                    notification.read
                      ? 'bg-muted/50 border-border'
                      : 'bg-primary/5 border-primary/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className={`font-medium ${notification.read ? '' : 'font-semibold'}`}>
                          {notification.title}
                        </h4>
                        {!notification.read && (
                          <Badge variant="default" className="h-5 px-1.5 text-xs">
                            New
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!notification.read && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markAsRead(notification.id)}
                          className="h-8 w-8 p-0"
                          aria-label="Mark as read"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(notification.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        aria-label="Delete notification"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>

        {/* Push Notification Permission */}
        {pushSupported && (
          <div className="pt-4 border-t mt-4 px-6 pb-4">
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Phone Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    {pushPermission === 'granted' 
                      ? 'Notifications will appear on your phone'
                      : pushPermission === 'denied'
                      ? 'Notifications are blocked. Please enable in browser settings.'
                      : 'Enable to receive notifications on your phone'}
                  </p>
                </div>
              </div>
              {pushPermission !== 'granted' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={requestPushPermission}
                  disabled={pushPermission === 'denied'}
                >
                  {pushPermission === 'denied' ? 'Blocked' : 'Enable'}
                </Button>
              )}
              {pushPermission === 'granted' && (
                <Badge variant="default" className="bg-green-500">
                  Enabled
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Person Notification Settings */}
        {persons.length > 0 && (
          <div className="pt-4 border-t mt-4 px-6 pb-4">
            <h3 className="text-sm font-semibold mb-3">Notification Settings</h3>
            <div className="space-y-3">
              {personsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                persons.map((person) => {
                  const isEnabled = personNotifications[person.id] !== false;
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                    >
                      <Label
                        htmlFor={`notify-${person.id}`}
                        className="font-medium cursor-pointer flex-1"
                      >
                        {person.name}
                      </Label>
                      <Switch
                        id={`notify-${person.id}`}
                        checked={isEnabled}
                        onCheckedChange={(checked) =>
                          handleTogglePersonNotification(person.id, checked === true)
                        }
                      />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Global Toggle Button */}
        <div className="pt-4 border-t mt-4">
          <Button
            variant="destructive"
            onClick={handleToggleAllNotifications}
            className="w-full gap-2"
            aria-label={allNotificationsEnabled ? 'Disable all notifications' : 'Enable all notifications'}
            disabled={persons.length === 0}
          >
            <BellOff className="h-4 w-4" />
            {allNotificationsEnabled ? 'Stop All Notifications' : 'Turn All Notifications On'}
          </Button>
        </div>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Notification</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this notification? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

