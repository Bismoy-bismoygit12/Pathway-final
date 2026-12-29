'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { NotificationItem, NotificationSettings } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  settings: NotificationSettings;
  updateSettings: (newSettings: Partial<NotificationSettings>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  addNotification: (item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const userId = currentUser?.id || null;
  const storageKey = userId ? `pathway_notifications_${userId}` : null;
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Load only the signed-in user's real notifications. Logged-out visitors get none
  // (no 401 calls), and one user's list is never shown to another on a shared device.
  useEffect(() => {
    localStorage.removeItem('pathway_notifications');
    if (!userId || !storageKey) {
      setNotifications([]);
      return;
    }
    let cancelled = false;
    try {
      const raw = localStorage.getItem(storageKey);
      setNotifications(raw ? JSON.parse(raw) : []);
    } catch {
      setNotifications([]);
    }
    api.get('/notifications').then((res) => {
      if (cancelled) return;
      if (res.success && Array.isArray(res.data?.notifications)) {
        setNotifications(res.data.notifications);
        localStorage.setItem(storageKey, JSON.stringify(res.data.notifications));
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, storageKey]);

  const persist = (items: NotificationItem[]) => {
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(items));
  };

  const [settings, setSettings] = useState<NotificationSettings>(() => {
    const raw = localStorage.getItem('pathway_notification_settings');
    return raw
      ? JSON.parse(raw)
      : {
          emailAlerts: true,
          smsAlerts: true,
          browserAlerts: false,
          dailyGoalReminders: true,
          visitReminders: true,
          motivationalPings: true,
          rewardPings: true,
          quietHoursStart: '22:00',
          quietHoursEnd: '08:00'
        };
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id: string) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(updated);
    persist(updated);
    api.patch(`/notifications/${id}/read`).catch(() => {});
  };

  const markAllAsRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    persist(updated);
    api.patch('/notifications/read-all').catch(() => {});
  };

  const addNotification = (item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => {
    const newItem: NotificationItem = {
      ...item,
      id: `notif-${Date.now()}`,
      createdAt: 'Just now',
      read: false
    };
    const updated = [newItem, ...notifications];
    setNotifications(updated);
    persist(updated);
  };

  const updateSettings = (newSettings: Partial<NotificationSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem('pathway_notification_settings', JSON.stringify(updated));
  };

  const clearAll = () => {
    setNotifications([]);
    if (storageKey) localStorage.removeItem(storageKey);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        settings,
        updateSettings,
        markAsRead,
        markAllAsRead,
        clearAll,
        addNotification
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
