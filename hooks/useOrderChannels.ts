import { useEffect, useState } from 'react';
import { storeSettingsService, type ChatOrderChannels } from '@/services/storeSettingsService';

export function useOrderChannels() {
  const [channels, setChannels] = useState<ChatOrderChannels | null>(null);

  useEffect(() => {
    let cancelled = false;
    storeSettingsService
      .getOrderChannels()
      .then((data) => {
        if (!cancelled) setChannels(data);
      })
      .catch(() => {
        if (!cancelled) setChannels(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return channels;
}

export function enabledOrderChannels(channels: ChatOrderChannels | null) {
  if (!channels) return [];
  return (
    [
      ['whatsapp', channels.whatsapp],
      ['facebook', channels.facebook],
      ['instagram', channels.instagram],
    ] as const
  ).filter(([, channel]) => channel.enabled);
}
