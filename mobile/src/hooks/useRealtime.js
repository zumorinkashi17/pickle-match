// mobile/src/hooks/useRealtime.js
import { useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../supabase';

export function useRealtime(channelName, subscriptions, onChange, enabled = true) {
  const callbackRef = useRef(onChange);
  const timerRef = useRef(null);

  useEffect(() => {
    callbackRef.current = onChange;
  }, [onChange]);

  const triggerReload = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      callbackRef.current?.();
    }, 250);
  }, []);

  const subsKey = JSON.stringify(subscriptions);

  // 1. Supabase Realtime subscription (unique channel per mount)
  useEffect(() => {
    if (!enabled || !subscriptions?.length) return undefined;

    const uniqueName = `${channelName}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    let channel = supabase.channel(uniqueName);

    subscriptions.forEach(({ table, filter }) => {
      const config = { event: '*', schema: 'public', table };
      if (filter) config.filter = filter;
      channel = channel.on('postgres_changes', config, triggerReload);
    });

    channel.subscribe();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(channel);
    };
  }, [channelName, subsKey, enabled, triggerReload]);

  // 2. Refresh silently whenever the user navigates back to this screen/tab
  useFocusEffect(
    useCallback(() => {
      if (enabled) callbackRef.current?.();
    }, [enabled])
  );

  // 3. Refresh silently when returning from background
  useEffect(() => {
    if (!enabled) return undefined;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') callbackRef.current?.();
    });
    return () => sub.remove();
  }, [enabled]);
}