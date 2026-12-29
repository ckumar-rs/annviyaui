import apiClient from './apiClient';
import type { AgentChatMessage, AgentChatResponse } from './storefrontAgentService';

export const adminAgentService = {
  chat: (messages: AgentChatMessage[], sessionId?: string) =>
    apiClient
      .post<AgentChatResponse>('/admin-agent/chat', { messages, sessionId })
      .then((r) => r.data),
};
