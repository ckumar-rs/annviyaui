import apiClient from './apiClient';

export type TeamMember = {
  userId: string;
  email: string;
  name?: string | null;
  role: string;
  status: string;
  createdAt: string;
};

export type TeamInvite = {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string | null;
};

export type CreateTeamInviteResult = TeamInvite & {
  token?: string | null;
  inviteLink?: string | null;
  emailSent: boolean;
};

export const teamService = {
  listMembers: () =>
    apiClient.get<TeamMember[]>('/admin/team/members').then((r) => r.data),

  listInvites: () =>
    apiClient.get<TeamInvite[]>('/admin/team/invites').then((r) => r.data),

  invite: (email: string, role: 'Owner' | 'Admin') =>
    apiClient
      .post<CreateTeamInviteResult>('/admin/team/invite', { email, role })
      .then((r) => r.data),

  revokeInvite: (id: string) =>
    apiClient.post(`/admin/team/revoke/${id}`).then((r) => r.data),

  removeMember: (userId: string) =>
    apiClient.delete(`/admin/team/members/${userId}`).then((r) => r.data),

  changeRole: (userId: string, role: 'Owner' | 'Admin') =>
    apiClient.put(`/admin/team/members/${userId}/role`, { role }).then((r) => r.data),
};