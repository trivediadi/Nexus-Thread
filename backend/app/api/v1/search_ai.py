import logging
from fastapi import APIRouter,Depends,HTTPException,Query,status
from sqlalchemy import select
from sqlalchemy.orm import selectinload,defer
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.posts import comment_count_subq
from app.core.database import get_db
from app.models.post import PostModel
from app.schemas.post import AISearchResponse
from app.services.ai_service import (
    generate_embedding,
    search_with_google_grounding,
    synthesize_community_posts
)
logger=logging.getLogger("uvicorn.error")
search_route=APIRouter(prefix="/search",tags=["AI Search"])

@search_route.get("/ai",response_model=AISearchResponse,status_code=status.HTTP_200_OK)
async def ai_search(query:str=Query(...,min_length=2,max_length=200,description="User search query"),similarity_threshold:float=Query(0.65,ge=0.0,le=1.0),db:AsyncSession=Depends(get_db)):
    clean_query=query.strip()
    if len(clean_query)<2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail="Search query must be at least 2 characters")
    try:
        query_vector=await generate_embedding(clean_query,task_type="RETRIEVAL_QUERY")
    except Exception:
        logger.exception("AI search embedding failed for query %r",clean_query)
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY,detail="AI search failed.Please try again later")
    distance_col=PostModel.embedding.cosine_distance(query_vector).label("distance")
    stmt=(select(PostModel,distance_col,comment_count_subq).options(selectinload(PostModel.author),defer(PostModel.embedding)).where(PostModel.embedding.is_not(None)).order_by(distance_col).limit(4))
    rows=(await db.execute(stmt)).all()
    relevant_posts = []
    for post, distance, count in rows:
        if (1.0 - float(distance)) >= similarity_threshold:
            post.comment_count = count or 0
            relevant_posts.append(post)
    if relevant_posts:
        try:
            summary=await synthesize_community_posts(clean_query,relevant_posts)
        except Exception:
            logger.exception("AI search synthesis failed for query %r",clean_query)
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY,detail="AI search failed.Please try again later")
        return AISearchResponse(
            query=clean_query,
            source_type="community_posts",
            answer=summary,
            recommended_posts=relevant_posts
        )
    try:
        web_answer,web_sources=await search_with_google_grounding(clean_query)
    except Exception:
        logger.exception("AI search grounding failed for query %r",clean_query)
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY,detail="AI search failed.Please try again later")
    return AISearchResponse(
        query=clean_query,
        source_type="google_search",
        answer=web_answer,
        web_sources=web_sources
    )
        
    
