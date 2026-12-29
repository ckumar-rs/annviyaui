export function AnnviyaLotus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 68" className={className} fill="currentColor" aria-hidden="true">
      <path d="M40 2c3.2 10 4.2 20 .2 34C36.2 22 37 12 40 2z" />
      <path d="M39 18C28 15 16 19 11 30c11-.4 20-2.2 28-8 1.2-1.6 1.4-3 0-4z" />
      <path d="M41 18c11-3 23 1 28 12-11-.4-20-2.2-28-8-1.2-1.6-1.4-3 0-4z" />
      <path d="M36 24C24 18 10 24 4 36c12-2 22-2.4 32-1.2-.4-4-.2-7 0-10.8z" />
      <path d="M44 24c12-6 26 0 32 12-12-2-22-2.4-32-1.2.4-4 .2-7 0-10.8z" />
      <path d="M33 33c-6 5-9 11-4 14 4-3 8-7 10-12-2-.6-4-1.2-6-2z" opacity="0.95" />
      <path d="M47 33c6 5 9 11 4 14-4-3-8-7-10-12 2-.6 4-1.2 6-2z" opacity="0.95" />
      <path d="M22 50c6 6 14 9 18 9s12-3 18-9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M30 56c3.4 3.2 7 4.6 10 4.6s6.6-1.4 10-4.6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function AnnviyaGrain({ className }: { className?: string }) {
  const grains: Array<[number, number]> = [
    [46, 18],
    [50, 26],
    [42, 30],
    [36, 38],
    [174, 22],
    [168, 30],
    [180, 34],
    [186, 42],
  ];
  return (
    <svg viewBox="0 0 220 56" className={className} fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M8 50c28-6 48-22 42-44" strokeWidth="1" />
      <path d="M18 48c22-4 40-18 36-40" strokeWidth="1" />
      <path d="M30 50c16-2 28-12 24-30" strokeWidth="1" />
      <path d="M178 50c-16-2-28-12-24-30" strokeWidth="1" />
      <path d="M190 48c-22-4-40-18-36-40" strokeWidth="1" />
      <path d="M202 50c-28-6-48-22-42-44" strokeWidth="1" />
      <path d="M20 50h180" strokeWidth="0.6" opacity="0.7" />
      {grains.map(([cx, cy]) => (
        <ellipse
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          rx="3.2"
          ry="5"
          transform={`rotate(-18 ${cx} ${cy})`}
          strokeWidth="0.8"
        />
      ))}
    </svg>
  );
}

export type AnnviyaPackTone = 'ivory' | 'green' | 'earth' | 'terra' | 'burgundy';

export function AnnviyaPack({
  tone,
  collection,
  variety,
  weight = '5 kg',
  band,
  bandTone,
}: {
  tone: AnnviyaPackTone;
  collection: string;
  variety: string;
  weight?: string;
  band?: string;
  bandTone?: 'green' | 'gold';
}) {
  return (
    <div className={`av-pack av-pack-${tone}`}>
      <div className="av-pack-inner">
        <AnnviyaLotus className="av-pack-lotus" />
        <p className="av-pack-name">Annviya</p>
        <p className="av-pack-essence">The Essence of Goodness</p>
        {band ? (
          <p className={`av-pack-band av-band-${bandTone || 'green'}`}>{band}</p>
        ) : (
          <span className={`av-pack-rule ${tone === 'green' ? 'av-rule-gold' : ''}`} />
        )}
        <p className="av-pack-collection">{collection}</p>
        <p className="av-pack-variety">{variety}</p>
        <div className="av-pack-foot">
          <AnnviyaGrain className="av-pack-grain" />
          <p className="av-pack-weight">Net weight {weight}</p>
        </div>
      </div>
    </div>
  );
}

export async function downloadAnnviyaBrochure() {
  const href = '/brand/annviya-site/annvya-brochure.pdf';
  try {
    const response = await fetch(href);
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !type.includes('pdf')) {
      throw new Error('not a pdf');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ANNVIYA-brochure.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    window.location.assign(href);
  }
}
