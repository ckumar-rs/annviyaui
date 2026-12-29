import { conversionService } from '@/services/conversionService';

type CaptureCartLine = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  selectedColor?: string | null;
  selectedSize?: string | null;
};

type CaptureOpts = {
  phone?: string;
  smsConsent?: boolean;
  whatsappConsent?: boolean;
};

/** Fire-and-forget snapshot for abandoned-cart recovery (no-ops on Free / disabled). */
export function captureAbandonedCartSnapshot(
  email: string,
  items: CaptureCartLine[],
  currency = 'INR',
  opts?: CaptureOpts
) {
  const trimmed = email.trim();
  if (!trimmed || items.length === 0) return;

  void conversionService
    .captureAbandoned({
      email: trimmed,
      currency,
      phone: opts?.phone,
      smsConsent: Boolean(opts?.smsConsent),
      whatsappConsent: Boolean(opts?.whatsappConsent),
      items: items.map((i) => ({
        productId: i.productId,
        name: i.name,
        imageUrl: i.image || '',
        unitPrice: i.price,
        quantity: i.quantity,
        selectedColor: i.selectedColor || undefined,
        selectedSize: i.selectedSize || undefined,
      })),
    })
    .catch(() => undefined);
}
