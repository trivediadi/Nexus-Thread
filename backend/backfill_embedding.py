import asyncio
from sqlalchemy import select

from app.models.post import PostModel
from app.models.user import UserModel  
from app.models.comment import CommentModel  
from app.models.vote import PostVoteModel

from app.core.database import LocalSession
from app.services.ai_service import generate_embedding

async def backfill_post_embedding(delay_seconds:float=0.5)->None:
    async with LocalSession() as db:
        stmt=(
            select(PostModel).where(PostModel.embedding.is_(None)).order_by(PostModel.id.asc())
        )
        posts=(await db.execute(stmt)).scalars().all()
        if not posts:
            print("ALL posts are already embedded")
            return
        print(f"Found {len(posts)} posts without embeddings")
        for index,post in enumerate(posts,start=1):
            try:
                combined_text=f"Title: {post.title}\n\n{post.content}".strip()
                vector=await generate_embedding(combined_text,task_type="RETRIEVAL_DOCUMENT")
                post.embedding=vector
                await db.commit()
                
                await asyncio.sleep(delay_seconds)
            except Exception as e:
                await db.rollback()
                print(f"[{index}/{len(posts)}] Failed on Post {post.id}:{e}")
        print("Backfill completed ")
if __name__ == "__main__":
    asyncio.run(backfill_post_embedding())