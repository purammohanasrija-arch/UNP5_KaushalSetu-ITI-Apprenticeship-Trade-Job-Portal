import { auth } from './firebase.js';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveApiUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  if (!API_BASE) return pathOrUrl;
  return `${API_BASE}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export async function apiFetch(url, options = {}, requireToken = false) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const currentUser = auth.currentUser;
  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${idToken}`);
  } else if (requireToken) {
    throw new Error('Please sign in to continue.');
  }

  const response = await fetch(resolveApiUrl(url), {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed (${response.status})`);
  }

  return payload;
}

export function formatCurrencyINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatStatusLabel(status) {
  switch (status) {
    case 'applied':
      return 'Applied';
    case 'under_review':
      return 'Under Review';
    case 'shortlisted':
      return 'Shortlisted';
    case 'selected':
      return 'Selected';
    case 'completed':
      return 'Completed';
    case 'rejected':
      return 'Not Selected';
    case 'approved':
      return 'Approved';
    case 'pending':
      return 'Pending Review';
    case 'removed':
      return 'Removed';
    default:
      return status;
  }
}

export async function uploadResumeFile(file) {
  if (!file) throw new Error('No file selected.');
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('File must be 2 MB or smaller.');
  }
  const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a PDF, PNG, or JPG file.');
  }

  const base64Data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  return apiFetch(
    '/api/uploads/resume',
    {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      }),
    },
    true
  );
}
