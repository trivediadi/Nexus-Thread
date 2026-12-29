import apiClient from './client';

/**
 * Fetch nested comment tree for a post.
 * GET /posts/{post_id}/comments
 * Returns: CommentResponseSchema[] (root comments with nested `replies`)
 */
export async function getComments(postId) {
  const { data } = await apiClient.get(`/posts/${postId}/comments`);
  return data;
}

/**
 * Create a top-level comment or nested reply (requires authentication).
 * POST /posts/{post_id}/comments
 * Body (CommentCreateSchema): { content: string, parent_id?: number | null }
 * Returns (201): CommentResponseSchema
 */
export async function createComment(postId, { content, parent_id = null }) {
  const payload = {
    content: content.trim(),
    parent_id,
  };
  const { data } = await apiClient.post(`/posts/${postId}/comments`, payload);
  return data;
}

/**
 * Update an existing comment (owner only, requires authentication).
 * PATCH /posts/{post_id}/comments/{comment_id}
 * Body (CommentUpdateSchema): { content: string }
 * Returns: CommentResponseSchema
 */
export async function updateComment(postId, commentId, { content }) {
  const { data } = await apiClient.patch(`/posts/${postId}/comments/${commentId}`, {
    content: content.trim(),
  });
  return data;
}

/**
 * Delete a comment (owner only, requires authentication).
 * DELETE /posts/{post_id}/comments/{comment_id}
 * Returns (204): empty response
 */
export async function deleteComment(postId, commentId) {
  await apiClient.delete(`/posts/${postId}/comments/${commentId}`);
}

/**
 * Vote on a comment (requires authentication).
 * POST /posts/{post_id}/comments/{comment_id}/vote
 * Body (VoteCreateSchema): { dir: 1 | -1 | 0 }
 * Returns: { message: string, new_score: number }
 */
export async function voteComment(postId, commentId, dir) {
  const { data } = await apiClient.post(`/posts/${postId}/comments/${commentId}/vote`, { dir });
  return data;
}

/**
 * Fetch public comments authored by a specific user (no authentication required).
 * GET /comments/user/{user_id}?skip=0&limit=20
 * Returns (UserCommentResponseSchema[]):
 *  { id, content, score, post_id, parent_id, created_at, updated_at, post: { id, title } }
 */
export async function getUserComments(userId, { skip = 0, limit = 20 } = {}) {
  const { data } = await apiClient.get(`/comments/user/${userId}`, {
    params: { skip, limit },
  });
  return data;
}
