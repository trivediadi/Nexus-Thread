import apiClient from './client';

/**
 * Run semantic vector search over community posts with Google Search grounding fallback.
 * GET /search/ai
 * Query params:
 *  - query (string, min 2, max 200)
 *  - similarity_threshold (number, 0.0 - 1.0, default 0.65)
 * Returns (AISearchResponse):
 *  {
 *    query: string,
 *    source_type: "community_posts" | "google_search",
 *    answer: string,
 *    recommended_posts: PostResponseSchema[],
 *    web_sources: string[]
 *  }
 */
export async function searchAI(query, { similarity_threshold = 0.65 } = {}) {
  const { data } = await apiClient.get('/search/ai', {
    params: {
      query: query.trim(),
      similarity_threshold,
    },
  });
  return data;
}
