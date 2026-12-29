import { SEO } from '@/components/SEO';
import { AnnviyaBrandSite } from '@/components/annviya/AnnviyaBrandSite';

export default function Home() {
  return (
    <>
      <SEO
        title="Annviya rice: Basmati and Sona Masoori packs"
        description="Shop Annviya rice online: Basmati, Sona Masoori, brown rice, and heritage packs in 1 kg to 25 kg. Order on the site or on WhatsApp, Facebook, and Instagram."
        keywords="Annviya rice, buy basmati rice, Sona Masoori, brown rice, Contrivya"
        image="/brand/annviya-site/og.jpg"
      />
      <AnnviyaBrandSite />
    </>
  );
}
