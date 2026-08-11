import { API_BASE_URL, DEBUG_NETWORK } from '@/constants/config';
import type {
  Attendance,
  CheckResult,
  DatasetResult,
  HistoryFilters,
  NewUser,
  Permission,
  Schedule,
  User,
  VerifyResult,
} from '@/lib/types';

export interface ImageSource {
  uri: string;
  name?: string;
  type?: string;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const DEFAULT_TIMEOUT = 20000;
const LONG_TIMEOUT = 60000;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function detailMessage(detail: unknown): string | null {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => (item && typeof item === 'object' && 'msg' in item ? String((item as { msg: unknown }).msg) : JSON.stringify(item))).join(' · ');
  }
  if (detail && typeof detail === 'object' && 'msg' in detail) {
    return String((detail as { msg: unknown }).msg);
  }
  if (detail === null || detail === undefined) return null;
  return JSON.stringify(detail);
}

async function doFetch<T>(path: string, init?: RequestInit, timeout = DEFAULT_TIMEOUT): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    throw new ApiError(
      0,
      timedOut
        ? 'La solicitud tardó demasiado. Verifica tu conexión e inténtalo de nuevo.'
        : 'No se pudo conectar con el servidor. Verifica tu conexión.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (DEBUG_NETWORK) {
    console.log(`[api] ${init?.method ?? 'GET'} ${path} → ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const detail =
      body && typeof body === 'object' && 'detail' in body
        ? detailMessage((body as { detail: unknown }).detail)
        : null;
    throw new ApiError(response.status, detail ?? `Error ${response.status}`);
  }

  if (DEBUG_NETWORK && body !== null) {
    console.log(`[api] ${init?.method ?? 'GET'} ${path} → body:`, JSON.stringify(body).slice(0, 200));
  }

  return body as T;
}

async function request<T>(path: string, init?: RequestInit, timeout = DEFAULT_TIMEOUT): Promise<T> {
  const method = init?.method ?? 'GET';
  const maxAttempts = method === 'GET' ? 2 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await doFetch<T>(path, init, timeout);
    } catch (error) {
      const retryable = error instanceof ApiError && error.status === 0 && attempt < maxAttempts;
      if (!retryable) throw error;
      if (DEBUG_NETWORK) console.log(`[api] reintentando ${method} ${path} (intento ${attempt + 1})`);
      await delay(800);
    }
  }
  throw new Error('unreachable');
}

function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function imageField(name: string, image: ImageSource) {
  return { uri: image.uri, name: image.name ?? 'photo.jpg', type: image.type ?? 'image/jpeg' };
}

export const api = {
  listUsers: () => request<User[]>('/users'),

  createUser: (data: NewUser, images: ImageSource[]) => {
    const form = new FormData();
    form.append('email', data.email);
    form.append('full_name', data.full_name);
    form.append('department', data.department);
    form.append('is_admin', String(data.is_admin));
    images.forEach((image) => form.append('images', imageField('images', image) as unknown as string));
    return request<User>('/users', { method: 'POST', body: form }, LONG_TIMEOUT);
  },

  updateUser: (userId: string, data: Partial<NewUser>) =>
    request<User>(`/users/${userId}`, jsonInit('PATCH', data)),

  deleteUser: (userId: string) => request<void>(`/users/${userId}`, { method: 'DELETE' }),

  addFaceDataset: (userId: string, images: ImageSource[]) => {
    const form = new FormData();
    images.forEach((image) => form.append('images', imageField('images', image) as unknown as string));
    return request<DatasetResult>(`/users/${userId}/face-dataset`, { method: 'POST', body: form }, LONG_TIMEOUT);
  },

  verifyFace: (image: ImageSource) => {
    const form = new FormData();
    form.append('image', imageField('image', image) as unknown as string);
    return request<VerifyResult>('/users/verify-face', { method: 'POST', body: form });
  },

  listAttendance: () => request<Attendance[]>('/attendance'),

  createAttendance: (data: Partial<Attendance>) =>
    request<Attendance>('/attendance', jsonInit('POST', data)),

  checkIn: (image: ImageSource) => {
    const form = new FormData();
    form.append('image', imageField('image', image) as unknown as string);
    return request<CheckResult>('/attendance/check-in', { method: 'POST', body: form });
  },

  checkOut: (image: ImageSource) => {
    const form = new FormData();
    form.append('image', imageField('image', image) as unknown as string);
    return request<CheckResult>('/attendance/check-out', { method: 'POST', body: form });
  },

  attendanceHistory: (userId: string, filters?: HistoryFilters) => {
    const qs = new URLSearchParams(
      Object.entries(filters ?? {}).reduce<Record<string, string>>((acc, [key, value]) => {
        if (value !== undefined) acc[key] = String(value);
        return acc;
      }, {}),
    ).toString();
    return request<Attendance[]>(`/attendance/users/${userId}/history${qs ? `?${qs}` : ''}`);
  },

  areaHistory: (department: string, filters?: HistoryFilters) => {
    const qs = new URLSearchParams(
      Object.entries(filters ?? {}).reduce<Record<string, string>>((acc, [key, value]) => {
        if (value !== undefined) acc[key] = String(value);
        return acc;
      }, {}),
    ).toString();
    return request<Attendance[]>(
      `/attendance/areas/${encodeURIComponent(department)}/history${qs ? `?${qs}` : ''}`,
    );
  },

  updateAttendance: (attendanceId: string, data: Partial<Attendance>) =>
    request<Attendance>(`/attendance/${attendanceId}`, jsonInit('PATCH', data)),

  deleteAttendance: (attendanceId: string) =>
    request<void>(`/attendance/${attendanceId}`, { method: 'DELETE' }),

  listPermissions: () => request<Permission[]>('/permissions'),

  permissionHistory: (userId: string, statusFilter?: string) => {
    const params = new URLSearchParams({ user_id: userId });
    if (statusFilter) params.set('status_filter', statusFilter);
    return request<Permission[]>(`/permissions/history?${params.toString()}`);
  },

  createPermission: (data: Omit<Permission, 'id' | 'created_at'>) =>
    request<Permission>('/permissions', jsonInit('POST', data)),

  updatePermission: (permissionId: string, data: Partial<Permission>) =>
    request<Permission>(`/permissions/${permissionId}`, jsonInit('PATCH', data)),

  deletePermission: (permissionId: string) =>
    request<void>(`/permissions/${permissionId}`, { method: 'DELETE' }),

  listSchedules: () => request<Schedule[]>('/schedules'),

  createSchedule: (data: Omit<Schedule, 'id'>) =>
    request<Schedule>('/schedules', jsonInit('POST', data)),

  updateSchedule: (scheduleId: string, data: Partial<Schedule>) =>
    request<Schedule>(`/schedules/${scheduleId}`, jsonInit('PATCH', data)),

  deleteSchedule: (scheduleId: string) =>
    request<void>(`/schedules/${scheduleId}`, { method: 'DELETE' }),
};
