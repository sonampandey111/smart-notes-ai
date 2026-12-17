import { supabase } from './supabase';

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Avatar image must be 2 MB or smaller.');
  }
  const path = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) throw error;

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadOrganizationLogo(userId: string, file: File): Promise<string> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Logo image must be 2 MB or smaller.');
  }
  const path = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from('organization-logos')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) throw error;

  const { data } = supabase.storage.from('organization-logos').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadResume(
  userId: string,
  file: File
): Promise<{ path: string; filename: string }> {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Resume file must be 10 MB or smaller.');
  }
  const cleanName = sanitizeFileName(file.name);
  const path = `${userId}/${Date.now()}-${cleanName}`;
  const { error } = await supabase.storage
    .from('resumes')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) throw error;

  return { path, filename: file.name };
}

export async function getResumeSignedUrl(path: string): Promise<string> {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;

  const { data, error } = await supabase.storage
    .from('resumes')
    .createSignedUrl(path, 3600);

  if (error) throw error;
  return data.signedUrl;
}
