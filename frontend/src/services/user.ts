import { api } from './api';

export async function updateUserProfile(updates: {
  full_name?: string;
  phone?: string;
  city?: string;
  profile_image?: string;
}) {
  return api.patch('/users/profile', updates);
}

export async function changeUserPassword(currentPassword: string, newPassword: string) {
  return api.patch('/users/password', { currentPassword, newPassword });
}
