const LOGOS: Record<string, { src: string; kind: 'wordmark' | 'icon' }> = {
  amazon: { src: '/brand/marketplaces/amazon.svg', kind: 'wordmark' },
  flipkart: { src: '/brand/marketplaces/flipkart.svg', kind: 'wordmark' },
  zepto: { src: '/brand/marketplaces/zepto.svg', kind: 'wordmark' },
  meesho: { src: '/brand/marketplaces/meesho.png', kind: 'icon' },
  whatsapp: { src: '/brand/channels/whatsapp-icon.svg', kind: 'icon' },
  facebook: { src: '/brand/channels/facebook-icon.svg', kind: 'icon' },
  instagram: { src: '/brand/channels/instagram.svg', kind: 'icon' },
};

export function MarketplaceLogo({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  const logo = LOGOS[id];
  if (!logo) return null;

  return (
    <span className={['marketplace-logo-slot', className].filter(Boolean).join(' ')}>
      <img
        src={logo.src}
        alt=""
        aria-hidden="true"
        className={['marketplace-logo', logo.kind === 'icon' ? 'is-icon' : 'is-wordmark'].join(' ')}
        width={logo.kind === 'icon' ? 40 : 120}
        height={40}
        decoding="async"
      />
    </span>
  );
}
