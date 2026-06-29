import client from './client';

/**
 * Authenticate a user and receive a JWT token.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{token: string, expires_in: number, user: {id: string, username: string, role: string}}>}
 */
export async function login(username, password) {
  const response = await client.post('/api/v1/auth/login', { username, password });
  return response.data;
}

/**
 * List users with filtering, sorting, and pagination (admin only).
 * @param {Object} [params]
 * @param {number} [params.page]
 * @param {number} [params.page_size]
 * @param {string} [params.search]
 * @param {string} [params.sort_by]
 * @param {string} [params.sort_order]
 * @param {string} [params.country]
 * @param {string} [params.education]
 * @param {boolean} [params.is_active]
 * @returns {Promise<{items: Array, total: number, page: number, page_size: number}>}
 */
export async function getUsers(params) {
  const response = await client.get('/api/v1/users', { params });
  return response.data;
}

/**
 * Get a single user by ID.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export async function getUserById(id) {
  const response = await client.get(`/api/v1/users/${id}`);
  return response.data;
}

/**
 * Create a new user (admin only).
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export async function createUser(data) {
  const response = await client.post('/api/v1/users', data);
  return response.data;
}

/**
 * Update a user by ID.
 * @param {string} id
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export async function updateUser(id, data) {
  const response = await client.put(`/api/v1/users/${id}`, data);
  return response.data;
}

/**
 * Delete a user by ID (admin only).
 * @param {string} id
 * @returns {Promise<number>} HTTP status code (204 on success)
 */
export async function deleteUser(id) {
  const response = await client.delete(`/api/v1/users/${id}`);
  return response.status;
}

/**
 * Get the current user's profile.
 * @returns {Promise<Object>}
 */
export async function getProfile() {
  const response = await client.get('/api/v1/profile');
  return response.data;
}

/**
 * Update the current user's profile.
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export async function updateProfile(data) {
  const response = await client.put('/api/v1/profile', data);
  return response.data;
}

/**
 * Change the current user's password.
 * @param {string} oldPassword
 * @param {string} newPassword
 * @returns {Promise<{message: string}>}
 */
export async function changePassword(oldPassword, newPassword) {
  const response = await client.put('/api/v1/profile/password', {
    old_password: oldPassword,
    new_password: newPassword,
  });
  return response.data;
}

/**
 * Get audit log entries with filtering and pagination (admin only).
 * @param {Object} [params]
 * @param {number} [params.page]
 * @param {number} [params.page_size]
 * @param {string} [params.user_id]
 * @param {string} [params.action]
 * @param {string} [params.start_date]
 * @param {string} [params.end_date]
 * @returns {Promise<{items: Array, total: number, page: number, page_size: number}>}
 */
export async function getAuditLogs(params) {
  const response = await client.get('/api/v1/audit-logs', { params });
  return response.data;
}
