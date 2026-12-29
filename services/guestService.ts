import publicApiClient from './publicApiClient';

export interface GuestOrderItemPayload {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  customNumber?: string;
  writingColor?: string;
}

export interface GuestCheckoutPreview {
  subtotal: number;
  tax: number;
  shipping: number;
  totalAmount: number;
  couponApplied: boolean;
}

export interface GuestCheckoutPayload {
  email: string;
  name: string;
  items: GuestOrderItemPayload[];
  totalAmount: number;
  currency: string;
  couponCode?: string;
  captchaToken: string | null;
  checkoutLatitude?: number;
  checkoutLongitude?: number;
  /** card (default) or cod */
  paymentMethod?: 'card' | 'cod';
  shippingAddress: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
}

export interface GuestCheckoutResponse {
  orderCode: string | null;
  clientSecret: string | null;
  paymentIntentId: string | null;
  orderId: string | null;
  captchaWarning?: string | null;
}

export interface GuestOrderLine {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  selectedColor?: string;
  selectedSize?: string;
  customNumber?: string;
  writingColor?: string;
  product?: {
    id: string;
    name: string;
    imageUrl?: string;
    customizationPolicy?: string | null;
  };
}

export interface GuestOrderDetail {
  orderId?: string | null;
  orderCode: string;
  guestEmail?: string;
  totalAmount: number;
  status: string;
  trackingNumber?: string;
  trackingUrl?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  orderItems?: GuestOrderLine[];
}

export const guestService = {
  async previewTotal(
    items: GuestOrderItemPayload[],
    couponCode?: string,
    shippingCountry?: string
  ): Promise<GuestCheckoutPreview> {
    const response = await publicApiClient.post<GuestCheckoutPreview>('/guest/preview-total', {
      items,
      couponCode: couponCode || null,
      shippingCountry: shippingCountry?.trim() || null,
    });
    return response.data;
  },

  async checkout(payload: GuestCheckoutPayload): Promise<GuestCheckoutResponse> {
    const response = await publicApiClient.post<GuestCheckoutResponse>('/guest/checkout', payload);
    return response.data;
  },

  async getGuestOrder(orderCode: string): Promise<GuestOrderDetail> {
    const response = await publicApiClient.get<GuestOrderDetail>(
      `/guest/order/${encodeURIComponent(orderCode)}`
    );
    return response.data;
  },

  async lookupOrder(orderCode: string, email: string): Promise<GuestOrderDetail> {
    const response = await publicApiClient.post<GuestOrderDetail>('/guest/order/lookup', {
      orderCode,
      email,
    });
    return response.data;
  },

  async listReturns(orderCode: string, email: string) {
    const response = await publicApiClient.get(`/guest/order/${encodeURIComponent(orderCode)}/returns`, {
      params: { email },
    });
    return response.data;
  },

  async requestReturn(
    orderCode: string,
    email: string,
    reason: string,
    notes?: string,
    items?: { orderItemId: string; quantity: number }[]
  ) {
    const response = await publicApiClient.post(`/guest/order/${encodeURIComponent(orderCode)}/returns`, {
      email,
      reason,
      notes,
      items,
    });
    return response.data;
  },

  async cancelReturn(returnId: string, email: string) {
    const response = await publicApiClient.post(`/guest/returns/${returnId}/cancel`, { email });
    return response.data;
  },
};
