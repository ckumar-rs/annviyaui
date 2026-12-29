import Link from 'next/link';
import { enabledOrderChannels, useOrderChannels } from '@/hooks/useOrderChannels';
import { useMarketplaceShops } from '@/hooks/useMarketplaceShops';
import { MarketplaceLogo } from '@/components/MarketplaceLogo';

export function ChatOrderConnectLinks() {
  const channels = useOrderChannels();
  const enabled = enabledOrderChannels(channels);
  const shops = useMarketplaceShops();

  return (
    <>
      {enabled.map(([id, channel]) => (
        <li key={id}>
          <Link
            href={`/order?channel=${id}`}
            className="inline-flex min-h-11 items-center gap-2 hover:text-teal-700 transition-colors"
          >
            <MarketplaceLogo id={id} className="connect-logo" />
            <span className="min-w-0 break-words">Order on {channel.label}</span>
          </Link>
        </li>
      ))}
      {shops.map((shop) => (
        <li key={shop.id}>
          <a
            href={shop.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 hover:text-teal-700 transition-colors"
          >
            <MarketplaceLogo id={shop.id} className="connect-logo" />
            <span className="min-w-0 break-words">Shop on {shop.label}</span>
          </a>
        </li>
      ))}
    </>
  );
}
