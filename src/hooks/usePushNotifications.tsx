import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export interface PushNotificationPermission {
  permission: NotificationPermission;
  isSupported: boolean;
  requestPermission: () => Promise<NotificationPermission>;
}

/**
 * Hook to manage browser push notifications
 */
export function usePushNotifications(): PushNotificationPermission {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check if browser supports notifications
    if ('Notification' in window && 'serviceWorker' in navigator) {
      setIsSupported(true);
      setPermission(Notification.permission);
    } else {
      setIsSupported(false);
    }
  }, []);

  const requestPermission = async (): Promise<NotificationPermission> => {
    if (!isSupported) {
      toast({
        variant: 'destructive',
        title: 'Notifications not supported',
        description: 'Your browser does not support push notifications.',
      });
      return 'denied';
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        // Register service worker
        try {
          const registration = await navigator.serviceWorker.register('/sw.js');
          console.log('Service Worker registered:', registration);
        } catch (error) {
          console.error('Service Worker registration failed:', error);
        }
      }
      
      return result;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  };

  return {
    permission,
    isSupported,
    requestPermission,
  };
}

/**
 * Send a push notification to the user
 * @param title - Notification title
 * @param message - Notification message
 * @param data - Additional data to pass with notification
 */
export async function sendPushNotification(
  title: string,
  message: string,
  data?: Record<string, any>
): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        body: message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: data?.id || 'notification',
        data: {
          ...data,
          url: data?.url || '/',
        },
      });
    } catch (error) {
      console.error('Error sending push notification:', error);
      // Fallback to regular notification if service worker fails
      new Notification(title, {
        body: message,
        icon: '/favicon.ico',
      });
    }
  } else {
    // Fallback for browsers without service worker support
    new Notification(title, {
      body: message,
      icon: '/favicon.ico',
    });
  }
}

