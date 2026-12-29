import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  AnnviyaLotus,
  AnnviyaPack,
  downloadAnnviyaBrochure,
  type AnnviyaPackTone,
} from '@/components/annviya/AnnviyaMarks';
import { enabledOrderChannels, useOrderChannels } from '@/hooks/useOrderChannels';
import { useMarketplaceShops } from '@/hooks/useMarketplaceShops';
import { MarketplaceLogo } from '@/components/MarketplaceLogo';
import { AnnviyaHeroSlideshow } from '@/components/annviya/AnnviyaHeroSlideshow';

const MEDIA = '/brand/annviya-site/media';

const NAV = [
  ['#house', 'The house'],
  ['#blessing', 'The blessing'],
  ['#basmati', 'Basmati'],
  ['#daily', 'Daily'],
  ['#natural', 'Natural'],
  ['#heritage', 'Heritage'],
  ['#select', 'Select'],
] as const;

const TABLES = [
  ['#blessing', 'The blessing', 'The first handful, before the pot.'],
  ['#basmati', 'Basmati', 'For guests. Made for Celebrations.'],
  ['#daily', 'Daily', 'For the weekday. Goodness for Every Day.'],
  ['#natural', 'Natural', 'For the grain. As Nature Intended.'],
  ['#heritage', 'Heritage', 'For the recipe. Tastes of Home.'],
  ['#select', 'Select', 'For the gift. Gifts of Goodness.'],
] as const;

const COLLECTIONS: Array<{
  id: string;
  name: string;
  kicker: string;
  line: string;
  body: string;
  varieties: string;
  film: string;
  poster: string;
  tone: AnnviyaPackTone;
  packName: string;
  variety: string;
  band?: string;
  bandTone?: 'green' | 'gold';
  shopHref: string;
}> = [
  {
    id: 'basmati',
    name: 'Basmati',
    kicker: 'For guests',
    line: 'Made for Celebrations.',
    body: 'Guests are coming. The grain has to be long enough to notice.',
    varieties: 'Traditional Basmati · Aged Basmati · Premium Extra-Long Basmati · Everyday Basmati',
    film: `${MEDIA}/film-basmati.mp4`,
    poster: `${MEDIA}/biryani.jpg`,
    tone: 'ivory',
    packName: 'Basmati',
    variety: 'Traditional Basmati',
    shopHref: '/products?search=Basmati',
  },
  {
    id: 'daily',
    name: 'Daily',
    kicker: 'For the weekday',
    line: 'Goodness for Every Day.',
    body: 'The pot is already on the flame when someone asks what is for lunch.',
    varieties: 'Sona Masoori · HMT Rice · Kolam Rice · Raw Rice · Steam Rice',
    film: `${MEDIA}/film-daily.mp4`,
    poster: `${MEDIA}/kitchen.jpg`,
    tone: 'green',
    packName: 'Daily',
    variety: 'Sona Masoori',
    shopHref: '/products?search=Daily',
  },
  {
    id: 'natural',
    name: 'Natural',
    kicker: 'For the grain',
    line: 'As Nature Intended.',
    body: 'The bowl still looks like the field it left.',
    varieties: 'Brown Rice · Red Rice · Black Rice · Hand-Pounded Rice · Organic Rice (certified)',
    film: `${MEDIA}/film-natural.mp4`,
    poster: `${MEDIA}/natural.jpg`,
    tone: 'earth',
    packName: 'Natural',
    variety: 'Brown Rice',
    band: 'Wholegrain',
    bandTone: 'green',
    shopHref: '/products?search=Natural',
  },
  {
    id: 'heritage',
    name: 'Heritage',
    kicker: 'For the recipe',
    line: 'Tastes of Home.',
    body: 'The recipe already has a name in this house.',
    varieties: 'Ponni Rice · Matta Rice · Jeera Samba · Gobindobhog Rice · Idli Rice',
    film: `${MEDIA}/film-heritage.mp4`,
    poster: `${MEDIA}/heritage.jpg`,
    tone: 'terra',
    packName: 'Heritage',
    variety: 'Ponni Rice',
    shopHref: '/products?search=Heritage',
  },
  {
    id: 'select',
    name: 'Select',
    kicker: 'For the gift',
    line: 'Gifts of Goodness.',
    body: 'A box you carry to someone else’s table.',
    varieties:
      'Signature Basmati Collection · Premium Family Packs · Festive Rice Hampers · Special Occasion Collections',
    film: `${MEDIA}/film-select.mp4`,
    poster: `${MEDIA}/select.jpg`,
    tone: 'burgundy',
    packName: 'Select',
    variety: 'Signature Basmati Collection',
    band: 'Aged 12 Months',
    bandTone: 'gold',
    shopHref: '/products?search=Select',
  },
];

const SHELF = [
  {
    name: 'Sona Masoori',
    why: 'The weekday pot in Telangana and Andhra kitchens.',
    href: '/products/annviya-sona-masoori',
    tone: 'green' as const,
    collection: 'Daily',
    variety: 'Sona Masoori',
  },
  {
    name: 'HMT Rice',
    why: 'A grain people already ask for by name.',
    href: '/products/annviya-hmt-rice',
    tone: 'green' as const,
    collection: 'Daily',
    variety: 'HMT Rice',
  },
  {
    name: 'Basmati',
    why: 'Festivals, biryani, guests. Not the everyday fight.',
    href: '/products?search=Basmati',
    tone: 'ivory' as const,
    collection: 'Basmati',
    variety: 'Basmati',
  },
  {
    name: 'Brown Rice',
    why: 'One wholegrain, with a clear reason to switch.',
    href: '/products/annviya-brown-rice',
    tone: 'earth' as const,
    collection: 'Natural',
    variety: 'Brown Rice',
    band: 'Wholegrain',
    bandTone: 'green' as const,
  },
  {
    name: 'Steam & Raw',
    why: 'How this region already buys rice. Meet them there.',
    href: '/products?search=Steam%20Rice',
    tone: 'green' as const,
    collection: 'Daily',
    variety: 'Steam & Raw',
  },
];

function BrandFilm({
  src,
  poster,
  still,
  eager = false,
}: {
  src: string;
  poster: string;
  still: boolean;
  eager?: boolean;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loadVideo, setLoadVideo] = useState(eager);

  useEffect(() => {
    if (still || eager || loadVideo) return;
    const slot = slotRef.current;
    if (!slot) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setLoadVideo(true);
      },
      { rootMargin: '240px 0px', threshold: 0.15 },
    );
    observer.observe(slot);
    return () => observer.disconnect();
  }, [eager, loadVideo, still]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || still || !loadVideo) return;
    if (eager) {
      void video.play().catch(() => undefined);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [eager, loadVideo, still]);

  if (still) {
    return <img src={poster} alt="" className="av-still" loading={eager ? 'eager' : 'lazy'} />;
  }

  return (
    <div ref={slotRef} className="av-film-slot">
      <img src={poster} alt="" className="av-still" loading={eager ? 'eager' : 'lazy'} />
      {loadVideo ? (
        <video
          ref={videoRef}
          className="av-film"
          autoPlay={eager}
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          src={src}
        />
      ) : null}
    </div>
  );
}

export function AnnviyaBrandSite() {
  const orderChannels = useOrderChannels();
  const chatOrders = enabledOrderChannels(orderChannels);
  const marketplaceShops = useMarketplaceShops();
  const [menuOpen, setMenuOpen] = useState(false);
  const [still, setStill] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const arriveTimer = useRef<number>(0);
  const arriveWait = useRef<(() => void) | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setStill(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const ids = NAV.map(([href]) => href.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveHref(`#${visible.target.id}`);
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0.2, 0.45, 0.7] },
    );
    ids.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(arriveTimer.current);
      arriveWait.current?.();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const playArrival = (section: HTMLElement) => {
    document.querySelectorAll('.is-arriving').forEach((node) => node.classList.remove('is-arriving'));
    void section.offsetWidth;
    section.classList.add('is-arriving');
    window.clearTimeout(arriveTimer.current);
    arriveTimer.current = window.setTimeout(() => section.classList.remove('is-arriving'), 1200);
    const expectedTop = section.id === 'top' ? 0 : 72;
    if (Math.abs(section.getBoundingClientRect().top - expectedTop) > 16) {
      section.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  };

  const goToSection = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!href.startsWith('#')) return;
    event.preventDefault();
    closeMenu();
    arriveWait.current?.();
    window.clearTimeout(arriveTimer.current);
    const id = href.slice(1) || 'top';
    const target = document.getElementById(id);
    if (!target) return;
    setActiveHref(href === '#top' ? '' : href);
    window.history.replaceState(null, '', href);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const headerOffset = 72;
    const alreadyThere = Math.abs(target.getBoundingClientRect().top - (id === 'top' ? 0 : headerOffset)) < 12;

    const arrive = () => {
      arriveWait.current = null;
      if (!reduce && id !== 'top') playArrival(target);
    };

    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (reduce || alreadyThere) {
        arrive();
        return;
      }
      const onScrollEnd = () => {
        window.removeEventListener('scrollend', onScrollEnd);
        window.clearTimeout(arriveTimer.current);
        arrive();
      };
      arriveWait.current = () => {
        window.removeEventListener('scrollend', onScrollEnd);
        window.clearTimeout(arriveTimer.current);
      };
      window.addEventListener('scrollend', onScrollEnd, { once: true });
      arriveTimer.current = window.setTimeout(onScrollEnd, 1600);
    });
  };

  return (
    <div className="annviya-brand">
      <header className="av-header">
        <div className="av-header-inner">
          <a href="#top" className="av-logo" onClick={goToSection('#top')}>
            <AnnviyaLotus className="av-logo-mark" />
            <span className="av-logo-name">Annviya</span>
          </a>
          <nav className="av-nav" aria-label="Brand">
            {NAV.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className={activeHref === href ? 'is-active' : undefined}
                aria-current={activeHref === href ? 'true' : undefined}
                onClick={goToSection(href)}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="av-header-actions">
            <Link href="/products" className="av-shop-link">
              Shop
            </Link>
            {chatOrders.length > 0 ? (
              <Link href="/order" className="av-shop-link">
                Order
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            className="av-menu-btn"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        {menuOpen ? (
          <nav className="av-mobile-nav" aria-label="Brand">
            {NAV.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className={activeHref === href ? 'is-active' : undefined}
                aria-current={activeHref === href ? 'true' : undefined}
                onClick={goToSection(href)}
              >
                {label}
              </a>
            ))}
            <a href="#marketplaces" onClick={goToSection('#marketplaces')}>
              Shop marketplaces
            </a>
          </nav>
        ) : null}
      </header>

      <main id="top">
        <section className="av-hero">
          <AnnviyaHeroSlideshow still={still} />
          <div className="av-shade" />
          <div className="av-hero-copy">
            <AnnviyaLotus className="av-hero-lotus" />
            <h1 className="av-hero-title">
              <span className="av-hero-brand">Annviya</span>{' '}
              <span className="av-hero-query">rice</span>
            </h1>
            <p className="av-kicker">The Essence of Goodness</p>
            <p className="av-voice-lg">Every Grain, A Blessing</p>
            <p className="av-lead">
              Basmati for guests, Sona Masoori for the weekday pot, brown rice and heritage packs from 1 kg to 25 kg.
              Shop the house catalog, or order the same rice on WhatsApp, Facebook, and Instagram.
            </p>
            <div className="av-cta-row">
              <Link href="/products" className="av-cta">
                Shop rice packs
              </Link>
              {chatOrders.length > 0 ? (
                <a href="#order" className="av-cta-ghost" onClick={goToSection('#order')}>
                  Order on chat
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <section id="house" className="av-house" data-context="house">
          <div className="av-house-grid">
            <div>
              <p className="av-deepgold">The house</p>
              <h2>What is Annviya rice?</h2>
              <p className="av-body">
                Annviya rice is the Contrivya rice house: Basmati, Daily, Natural, Heritage, and Select packs.
                Ann comes from Anna, Sanskrit for food, grain and nourishment. Viya is drawn from Contrivya, so
                the house name stays in the brand.
              </p>
              <p className="av-house-quote">
                Food is more than something we eat. It represents life, tradition, family, health and prosperity.
              </p>
            </div>
            <div>
              <p className="av-deepgold">One blessing. Five tables.</p>
              <ol className="av-tables">
                {TABLES.map(([href, title, copy]) => (
                  <li key={href}>
                    <a href={href} onClick={goToSection(href)}>
                      {title}
                    </a>
                    <span>{copy}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="blessing" className="av-blessing" data-context="blessing">
          <BrandFilm src={`${MEDIA}/film-blessing.mp4`} poster={`${MEDIA}/blessing.jpg`} still={still} />
          <div className="av-shade" />
          <div className="av-blessing-copy">
            <p className="av-kicker">The ritual</p>
            <h2>Every Grain, A Blessing</h2>
            <p className="av-lead">Before the rice goes in, a handful is set aside. That is the whole idea.</p>
          </div>
        </section>

        {COLLECTIONS.map((collection, index) => (
          <section key={collection.id} id={collection.id} className="av-chapter" data-context={collection.id}>
            <div className={`av-chapter-media${index % 2 ? ' is-end' : ''}`}>
              <BrandFilm src={collection.film} poster={collection.poster} still={still} />
            </div>
            <div className="av-chapter-copy">
              <p className="av-deepgold">{collection.kicker}</p>
              <h2>{collection.name} rice</h2>
              <p className="av-line">{collection.line}</p>
              <p className="av-body">{collection.body}</p>
              <p className="av-body">{collection.varieties}</p>
              <div className="av-pack-wrap">
                <AnnviyaPack
                  tone={collection.tone}
                  collection={collection.packName}
                  variety={collection.variety}
                  band={collection.band}
                  bandTone={collection.bandTone}
                />
              </div>
              <Link href={collection.shopHref} className="av-shop-collection">
                Shop {collection.name} rice
              </Link>
            </div>
          </section>
        ))}

        <section id="shelf" className="av-shelf" data-context="shelf">
          <div className="av-shelf-inner">
            <p className="av-deepgold">Where it begins</p>
            <h2>Which Annviya rice packs can I buy?</h2>
            <p className="av-body">Telangana and Andhra first. Packs of 1 kg, 5 kg, 10 kg and 25 kg.</p>
            <div className="av-range-wrap">
              <table className="av-range">
                <caption>Annviya rice collections, typical use, and shop links</caption>
                <thead>
                  <tr>
                    <th scope="col">Collection</th>
                    <th scope="col">Best for</th>
                    <th scope="col">Varieties</th>
                    <th scope="col">Shop</th>
                  </tr>
                </thead>
                <tbody>
                  {COLLECTIONS.map((collection) => (
                    <tr key={collection.id}>
                      <th scope="row">{collection.name}</th>
                      <td>{collection.kicker}</td>
                      <td>{collection.varieties}</td>
                      <td>
                        <Link href={collection.shopHref}>Shop {collection.name} rice</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="av-shelf-grid">
              {SHELF.map((item) => (
                <li key={item.name}>
                  <Link href={item.href}>
                    <AnnviyaPack
                      tone={item.tone}
                      collection={item.collection}
                      variety={item.variety}
                      band={item.band}
                      bandTone={item.bandTone}
                    />
                    <h3>{item.name}</h3>
                    <p>{item.why}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {chatOrders.length > 0 ? (
          <section id="order" className="av-order" data-context="order">
            <div className="av-order-inner">
              <p className="av-deepgold">Order from this house</p>
              <h2>WhatsApp, Facebook, Instagram</h2>
              <p className="av-body">
                Message the store, pick a pack, and place a cash-on-delivery order. Same rice, same prices as the shop.
              </p>
              <div className="av-order-grid">
                {chatOrders.map(([id, channel]) => (
                  <Link key={id} href={`/order?channel=${id}`} className="av-order-card av-marketplace-card">
                    <MarketplaceLogo id={id} className="av-marketplace-logo" />
                    <span className="av-order-kicker">Order on</span>
                    <strong>{channel.label}</strong>
                    <span>Message HELP to order</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section id="faq" className="av-faq" data-context="faq">
          <div className="av-faq-inner">
            <p className="av-deepgold">Before you order</p>
            <h2>Annviya rice questions</h2>
            <dl className="av-faq-list">
              <div>
                <dt>What rice does Annviya sell?</dt>
                <dd>
                  Annviya sells Basmati, Daily, Natural, Heritage, and Select rice. Daily includes Sona Masoori, HMT,
                  Kolam, raw rice, and steam rice.
                </dd>
              </div>
              <div>
                <dt>What pack sizes are available?</dt>
                <dd>Packs include 1 kg, 5 kg, 10 kg, and 25 kg. Prices display in INR.</dd>
              </div>
              <div>
                <dt>How do I buy Annviya rice online?</dt>
                <dd>
                  Use the <Link href="/products">Annviya rice catalog</Link> to add a pack to the cart, or open{' '}
                  <Link href="/collections">rice collections</Link> to browse by table.
                </dd>
              </div>
              <div>
                <dt>Can I order Annviya rice on WhatsApp?</dt>
                <dd>
                  Yes. Open <Link href="/order">chat ordering</Link>, send HELP, pick a rice name, and confirm cash on
                  delivery at the same shop prices.
                </dd>
              </div>
              <div>
                <dt>Is marketplace rice the same as the house shop?</dt>
                <dd>
                  Annviya is sold on Amazon, Flipkart, Zepto, and Meesho. The house shop and chat orders use the live
                  catalog prices.
                </dd>
              </div>
              <div>
                <dt>Where does Annviya deliver?</dt>
                <dd>
                  Delivery coverage is confirmed at checkout for the address you enter. See{' '}
                  <Link href="/help">help and delivery</Link> if you need a pin-code check.
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="marketplaces" className="av-order av-marketplaces" data-context="marketplaces">
          <div className="av-order-inner">
            <p className="av-deepgold">Also on the shelf</p>
            <h2>Amazon, Flipkart, Zepto, Meesho</h2>
            <p className="av-body">
              Shop Annviya rice on the marketplaces you already use. The house shop stays here for the same packs.
            </p>
            <div className="av-marketplace-grid">
              {marketplaceShops.map((shop) => (
                <a
                  key={shop.id}
                  href={shop.href}
                  className="av-order-card av-marketplace-card"
                  target="_blank"
                  rel="noreferrer"
                >
                  <MarketplaceLogo id={shop.id} className="av-marketplace-logo" />
                  <span className="av-order-kicker">Shop on</span>
                  <strong>{shop.label}</strong>
                  <span>Open {shop.label}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="av-house av-close" data-context="close">
          <div className="av-house-grid">
            <div>
              <p className="av-deepgold">When the pot is ready</p>
              <h2>Shop Annviya rice packs</h2>
              <p className="av-body">
                Basmati, Daily, Natural, Heritage, and Select packs from 1 kg to 25 kg. Same catalog prices as chat
                orders.
              </p>
              <Link href="/products" className="av-cta">
                Shop rice packs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="av-footer">
        <AnnviyaLotus className="av-footer-lotus" />
        <p className="av-footer-name">Annviya</p>
        <p className="av-footer-line">Consistent. Pure. Annviya.</p>
        <button type="button" className="av-brochure" onClick={() => void downloadAnnviyaBrochure()}>
          Brochure
        </button>
        <div>
          <Link href="/products" className="av-footer-shop">
            Shop rice packs
          </Link>
        </div>
        <nav className="av-footer-links" aria-label="Site pages">
          <Link href="/collections">Rice collections</Link>
          <Link href="/about">About Annviya</Link>
          <Link href="/help">Help and delivery</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        {chatOrders.length > 0 ? (
          <div className="av-footer-order av-footer-marketplaces">
            {chatOrders.map(([id, channel]) => (
              <Link key={id} href={`/order?channel=${id}`}>
                <MarketplaceLogo id={id} className="av-marketplace-logo" />
                <span>{channel.label}</span>
              </Link>
            ))}
          </div>
        ) : null}
        <div className="av-footer-order av-footer-marketplaces">
          {marketplaceShops.map((shop) => (
            <a key={shop.id} href={shop.href} target="_blank" rel="noreferrer">
              <MarketplaceLogo id={shop.id} className="av-marketplace-logo" />
              <span>{shop.label}</span>
            </a>
          ))}
        </div>
        <p className="av-footer-brand">A Contrivya Enterprise brand</p>
      </footer>
    </div>
  );
}
