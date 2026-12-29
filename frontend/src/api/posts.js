import apiClient from './client';

/**
 * List posts with optional sorting, pagination, search prefix, and user filter.
 * GET /posts/
 * Query: { skip, limit, sort_by: "new" | "top" | "hot", search, user_id }
 * Returns: PostResponseSchema[]
 */
export async function getPosts({
  sort_by = 'new',
  skip = 0,
  limit = 20,
  search,
  user_id,
} = {}) {
  const params = { skip, limit, sort_by };
  if (search?.trim()) params.search = search.trim();
  if (user_id !== undefined && user_id !== null && user_id !== '') {
    params.user_id = user_id;
  }

  const { data } = await apiClient.get('/posts/', { params });
  return data;
}

/**
 * Fetch posts submitted by a specific username.
 * GET /posts/{username}/submitted
 * Returns: PostResponseSchema[]
 */
export async function getUserSubmittedPosts(username) {
  const { data } = await apiClient.get(`/posts/${encodeURIComponent(username)}/submitted`);
  return data;
}

/**
 * Fetch a single post by ID.
 * Note: The FastAPI backend does not currently expose GET /posts/{post_id}
 * (only PATCH and DELETE exist on that path), so we look up the post from
 * GET /posts/ to avoid triggering 405 Method Not Allowed errors.
 */
export async function getPostById(postId) {
  const numericId = Number(postId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error('Invalid post ID.');
  }

  const posts = await getPosts({ limit: 100, skip: 0, sort_by: 'new' });
  const match = posts.find((item) => item.id === numericId);
  if (!match) {
    const error = new Error('Post not found.');
    error.response = { status: 404, data: { detail: 'Post not found' } };
    throw error;
  }
  return match;
}

/**
 * Create a new post (requires authentication).
 * POST /posts/create
 * Body (PostCreateSchema): { title: string, content: string }
 * Returns (201): PostResponseSchema
 */
export async function createPost({ title, content }) {
  const { data } = await apiClient.post('/posts/create', {
    title: title.trim(),
    content: content.trim(),
  });
  return data;
}

/**
 * Update an existing post (owner only, requires authentication).
 * PATCH /posts/{post_id}
 * Body (PostCreateSchema): { title: string, content: string }
 * Returns: PostResponseSchema
 */
export async function updatePost(postId, { title, content }) {
  const { data } = await apiClient.patch(`/posts/${postId}`, {
    title: title.trim(),
    content: content.trim(),
  });
  return data;
}

/**
 * Delete a post (owner only, requires authentication).
 * DELETE /posts/{post_id}
 */
export async function deletePost(postId) {
  const { data } = await apiClient.delete(`/posts/${postId}`);
  return data;
}

/**
 * Vote on a post (requires authentication).
 * POST /posts/{post_id}/vote
 * Body (VoteCreateSchema): { dir: 1 | -1 | 0 }
 * Returns: { message: string, new_score: number }
 */
export async function votePost(postId, dir) {
  const { data } = await apiClient.post(`/posts/${postId}/vote`, { dir });
  return data;
}

/**
 * Generate or fetch a cached AI TL;DR summary and tags for a post (requires authentication).
 * POST /posts/{post_id}/summarize
 * Returns (PostSummaryResponse): { post_id: number, tldr: string, ai_tags: string[], cached: boolean }
 */
export async function summarizePost(postId) {
  const { data } = await apiClient.post(`/posts/${postId}/summarize`);
  return data;
}

/**
 * Fetch the authenticated user's own voted posts (private, JWT-scoped).
 * GET /posts/me/votes?direction=up|down&skip=0&limit=20
 * Returns (VotedPostResponseSchema[]): PostResponseSchema & { user_vote: 1 | -1 }
 */
export async function getMyVotes({ direction, skip = 0, limit = 20 } = {}) {
  const params = { skip, limit };
  if (direction === 'up' || direction === 'down') {
    params.direction = direction;
  }

  const { data } = await apiClient.get('/posts/me/votes', { params });
  return data;
}
