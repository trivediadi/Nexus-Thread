import apiClient from './client';

/**
 * Register a new user account.
 * POST /user/register
 * Body (UserSchema): { name?: string | null, username: string, email: string, password: string }
 * Returns (UserResponseSchema): { id, name, username, email, is_active, is_superuser, created_at, updated_at }
 */
export async function registerUser({ name, username, email, password }) {
  const payload = {
    name: name?.trim() || null,
    username: username.trim(),
    email: email.trim(),
    password,
  };
  const { data } = await apiClient.post('/user/register', payload);
  return data;
}

/**
 * Authenticate a user and retrieve a JWT bearer token.
 * POST /user/login
 * Body (LoginSchema): { username: string, password: string }
 * Returns (TokenSchema): { access_token: string, token_type: "bearer" }
 */
export async function loginUser({ username, password }) {
  const payload = {
    username: username.trim(),
    password,
  };
  const { data } = await apiClient.post('/user/login', payload);
  return data;
}

/**
 * Fetch the currently authenticated user using the bearer token attached by client.js.
 * GET /user/is_auth
 * Returns (UserResponseSchema): { id, name, username, email, is_active, is_superuser, created_at, updated_at }
 */
export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/user/is_auth');
  return data;
}

/**
 * Request a password reset link for an account email.
 * POST /user/forgot-password
 * Body (ForgotPasswordSchema): { email: string }
 * Returns (MessageResponseSchema): { message: string }
 */
export async function forgotPassword(email) {
  const { data } = await apiClient.post('/user/forgot-password', {
    email: email.trim().toLowerCase(),
  });
  return data;
}

/**
 * Reset a user's password using a one-time reset token.
 * POST /user/reset-password
 * Body (ResetPasswordSchema): { token: string, new_password: string }
 * Returns (MessageResponseSchema): { message: string }
 */
export async function resetPassword({ token, new_password }) {
  const { data } = await apiClient.post('/user/reset-password', {
    token,
    new_password,
  });
  return data;
}

/**
 * Change password for the currently authenticated user (requires bearer token).
 * PATCH /user/change-password
 * Body (ChangePasswordSchema): { current_password: string, new_password: string }
 * Returns (MessageResponseSchema): { message: string }
 */
export async function changePassword({ current_password, new_password }) {
  const { data } = await apiClient.patch('/user/change-password', {
    current_password,
    new_password,
  });
  return data;
}

/**
 * Fetch a user's public profile (no authentication required).
 * GET /user/{user_id}
 * Returns (PublicUserSchema): { id, name, username, created_at }
 */
export async function getPublicProfile(userId) {
  const { data } = await apiClient.get(`/user/${userId}`);
  return data;
}

/**
 * Update the authenticated user's profile (display name).
 * PATCH /user/me
 * Body (UserUpdateSchema): { name: string } (1..100 chars, trimmed)
 * Returns (UserResponseSchema)
 */
export async function updateMyProfile({ name }) {
  const { data } = await apiClient.patch('/user/me', {
    name: name.trim(),
  });
  return data;
}
