import { API_BASE } from '../config.js';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || [];
  }
}

async function request(method, path, body, isForm = false) {
  const headers = {};
  if (method !== 'GET') headers['X-Requested-With'] = 'portfolio-admin';
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  let json = null;
  try { json = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !json || json.success === false) {
    throw new ApiError((json && json.message) || `Request failed (${res.status})`, res.status, json && json.errors);
  }
  return json;
}

const qs = (params = {}) => {
  const p = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  // public
  profile: () => request('GET', '/profile').then((r) => r.data),
  settings: () => request('GET', '/settings').then((r) => r.data),
  skills: () => request('GET', '/skills').then((r) => r.data),
  projects: (params) => request('GET', `/projects${qs(params)}`).then((r) => r.data),
  project: (slug) => request('GET', `/projects/${encodeURIComponent(slug)}`).then((r) => r.data),
  contact: (payload) => request('POST', '/contact', payload),

  // admin
  login: (username, password) => request('POST', '/auth/login', { username, password }).then((r) => r.data),
  logout: () => request('POST', '/auth/logout'),
  me: () => request('GET', '/auth/me').then((r) => r.data),
  changePassword: (currentPassword, newPassword) => request('PUT', '/auth/password', { currentPassword, newPassword }),
  stats: () => request('GET', '/stats').then((r) => r.data),
  adminProjects: (params) => request('GET', `/projects/admin/all${qs(params)}`),
  adminProject: (id) => request('GET', `/projects/admin/${id}`).then((r) => r.data),
  createProject: (data) => request('POST', '/projects', data).then((r) => r.data),
  updateProject: (id, data) => request('PUT', `/projects/${id}`, data).then((r) => r.data),
  deleteProject: (id) => request('DELETE', `/projects/${id}`),
  reorderProjects: (ids) => request('PATCH', '/projects/reorder', { ids }),
  updateProfile: (data) => request('PUT', '/profile', data).then((r) => r.data),
  updateSettings: (data) => request('PUT', '/settings', data).then((r) => r.data),
  createSkill: (data) => request('POST', '/skills', data).then((r) => r.data),
  updateSkill: (id, data) => request('PUT', `/skills/${id}`, data).then((r) => r.data),
  deleteSkill: (id) => request('DELETE', `/skills/${id}`),
  reorderSkills: (ids) => request('PATCH', '/skills/reorder', { ids }),
  messages: (page = 1) => request('GET', `/messages${qs({ page })}`),
  setMessageRead: (id, read) => request('PATCH', `/messages/${id}`, { read }).then((r) => r.data),
  deleteMessage: (id) => request('DELETE', `/messages/${id}`),
  upload: (files) => {
    const fd = new FormData();
    [...files].forEach((f) => fd.append('images', f));
    return request('POST', '/uploads', fd, true).then((r) => r.data);
  },
  deleteUpload: (publicId) => request('DELETE', '/uploads', { publicId }),
};
