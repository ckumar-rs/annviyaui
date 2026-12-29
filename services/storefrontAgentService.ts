import apiClient from './apiClient';
import publicApiClient from './publicApiClient';

export type AgentChatMessage = { role: 'user' | 'assistant'; content: string };

export type AgentProductCard = {
  id: string;
  name: string;
  slug?: string;
  price: number;
  imageUrl?: string;
};

export type AgentOrderCard = {
  id?: string;
  orderCode: string;
  status: string;
  total?: number;
};

export type AgentTicketCard = {
  id: string;
  subject: string;
  status: string;
  email?: string;
  createdAt: string;
};

export type AgentLink = { label: string; href: string };

export type AgentChatResponse = {
  reply: string;
  provider?: string;
  products?: AgentProductCard[];
  orders?: AgentOrderCard[];
  tickets?: AgentTicketCard[];
  links?: AgentLink[];
};

export const storefrontAgentService = {
  chat: (messages: AgentChatMessage[], sessionId?: string) =>
    apiClient
      .post<AgentChatResponse>('/storefront-agent/chat', { messages, sessionId })
      .then((r) => r.data)
      .catch(async (err) => {
        // Fall back to public client if auth interceptor fails for guests
        if (err?.response?.status === 401) {
          const r = await publicApiClient.post<AgentChatResponse>('/storefront-agent/chat', {
            messages,
            sessionId,
          });
          return r.data;
        }
        throw err;
      }),
};
