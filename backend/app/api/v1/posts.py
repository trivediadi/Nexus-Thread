import logging
from fastapi import APIRouter,Depends,status,HTTPException,Query,BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select,or_,func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload,defer
from typing import Literal

from app.api import deps
from app.models.user import UserModel
from app.models.post import PostModel
from app.models.comment import CommentModel
from app.schemas.post import PostCreateSchema,PostResponseSchema,PostSummaryResponse,VotedPostResponseSchema
from app.models.vote import PostVoteModel
from app.schemas.vote import VoteCreateSchema
from app.core.database import get_db,LocalSession
from app.services.ai_service import generate_post_summary,index_post_embedding

logger=logging.getLogger("uvicorn.error")
post_routes=APIRouter(prefix="/posts",tags=["Posts"])

comment_count_subq=(select(func.count(CommentModel.id)).where(CommentModel.post_id==PostModel.id).correlate(PostModel).scalar_subquery().label("comment_count"))
def _attach_comment_counts(rows):
    posts=[]
    for post,count in rows:
        post.comment_count=count or 0
        posts.append(post)
    return posts

@post_routes.post("/create",response_model=PostResponseSchema,status_code=status.HTTP_201_CREATED)
async def create(body:PostCreateSchema,background_tasks:BackgroundTasks,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    new_post=PostModel(title=body.title,content=body.content,user_id=user.id)
    db.add(new_post)
    await db.commit()
    result=await db.execute(
        select(PostModel).options(selectinload(PostModel.author)).where(PostModel.id==new_post.id)
    )
    created_post=result.scalar_one()

    background_tasks.add_task(
        index_post_embedding,
        post_id=created_post.id,
        title=created_post.title,
        content=created_post.content,
        session_factory=LocalSession
    )

    return created_post

@post_routes.get(
    "/me/votes",
    response_model=list[VotedPostResponseSchema],
    status_code=status.HTTP_200_OK,
)
async def get_my_votes(
    direction: Literal["up", "down"] | None = None,
    skip: int = Query(0,ge=0),
    limit: int = Query(20,ge=1,le=100),
    db: AsyncSession = Depends(get_db),
    user: UserModel = Depends(deps.is_authenticate),
):
    query = (
        select(PostModel, PostVoteModel.dir,comment_count_subq)
        .join(PostVoteModel, PostVoteModel.post_id == PostModel.id)
        .options(selectinload(PostModel.author),defer(PostModel.embedding))
        .where(PostVoteModel.user_id == user.id)
    )

    if direction == "up":
        query = query.where(PostVoteModel.dir == 1)
    elif direction == "down":
        query = query.where(PostVoteModel.dir == -1)

    query = (
        query.order_by(PostModel.created_at.desc(), PostModel.id.desc())
        .offset(skip)
        .limit(limit)
    )
    rows = (await db.execute(query)).all()

    return [
        VotedPostResponseSchema(
            id=post.id,
            title=post.title,
            content=post.content,
            score=post.score,
            user_id=post.user_id,
            author=post.author,
            created_at=post.created_at,
            updated_at=post.updated_at,
            tldr=post.tldr,
            ai_tags=post.ai_tags,
            comment_count=count or 0,
            user_vote=vote_dir,
        )
        for post, vote_dir,count in rows
    ]


@post_routes.get("/{username}/submitted",response_model=list[PostResponseSchema],status_code=status.HTTP_200_OK)
async def get_user_submitted_posts(username:str,skip:int=Query(0,ge=0),limit:int=Query(20,ge=1,le=100),db:AsyncSession=Depends(get_db)):
    normalized_username=username.strip().lower()
    user_results=await db.execute(select(UserModel).where(UserModel.username==normalized_username,UserModel.is_active.is_(True)))
    target_user=user_results.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="User not found")
    query=(select(PostModel,comment_count_subq).options(selectinload(PostModel.author),defer(PostModel.embedding)).where(PostModel.user_id==target_user.id).order_by(PostModel.created_at.desc(),PostModel.id.desc()).offset(skip).limit(limit))
    result=await db.execute(query)
    return _attach_comment_counts(result.all())

@post_routes.get("/",response_model=list[PostResponseSchema],status_code=status.HTTP_200_OK)
async def get_all_posts(db:AsyncSession=Depends(get_db),skip:int=Query(0,ge=0),limit:int=Query(20,ge=1,le=100),sort_by:Literal["new","top","hot"]="new",search:str|None= None,user_id:int|None=None):
    query=(
        select(PostModel,comment_count_subq).options(selectinload(PostModel.author),defer(PostModel.embedding))
    )
    if user_id is not None:
        query=query.where(PostModel.user_id==user_id)
    if search:
        escaped=(
            search.replace("\\","\\\\").replace("%","\\%").replace("_","\\_")
        )
        pattern=f"%{escaped}%"
        query=query.where(or_(PostModel.title.ilike(pattern,escape="\\"),PostModel.content.ilike(pattern,escape="\\")))
    if sort_by == "top":
        # Highest score of all time
        query = query.order_by(PostModel.score.desc(),PostModel.id.desc())    
    elif sort_by == "hot":
        # Basic Hot algorithm: High score, but newer posts break ties
        query = query.order_by(PostModel.score.desc(), PostModel.created_at.desc(),PostModel.id.desc())
    else:
        query = query.order_by(PostModel.created_at.desc(),PostModel.id.desc())
    query=query.offset(skip).limit(limit)
    result= await db.execute(query)
    return _attach_comment_counts(result.all())


@post_routes.get("/{post_id}",response_model=PostResponseSchema,status_code=status.HTTP_200_OK)
async def get_post_by_id(post_id:int,db:AsyncSession=Depends(get_db)):
    result=await db.execute(select(PostModel,comment_count_subq).options(selectinload(PostModel.author),defer(PostModel.embedding)).where(PostModel.id==post_id))
    row=result.one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post not found")
    post,count=row
    post.comment_count=count or 0
    return post



@post_routes.patch("/{post_id}",response_model=PostResponseSchema,status_code=status.HTTP_200_OK)
async def update_post(post_id:int,body:PostCreateSchema,background_tasks:BackgroundTasks,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    query=select(PostModel,comment_count_subq).options(selectinload(PostModel.author)).where(PostModel.id==post_id)
    result=await db.execute(query)
    row=result.one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post not found")
    post,count =row
    if post.user_id!=user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="Not authorized to edit this post")

    content_changed=(post.title!=body.title or post.content!=body.content)
    if content_changed:
        post.tldr=None
        post.ai_tags=None
        post.embedding=None
    post.title=body.title
    post.content=body.content
 
    await db.commit()
    await db.refresh(post,attribute_names=["title","content","updated_at","tldr","ai_tags"])
    post.comment_count=count or 0
    if content_changed:
        background_tasks.add_task(
            index_post_embedding,
            post_id=post.id,
            title=post.title,
            content=post.content,
            session_factory=LocalSession,
        )
    return post


@post_routes.delete("/{post_id}",status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(post_id:int,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    query=select(PostModel).where(PostModel.id==post_id)
    result=await db.execute(query)
    post=result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post not found")
    if post.user_id!=user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="Not authorized to delete")
    await db.delete(post)
    await db.commit()
    return None


@post_routes.post("/{post_id}/vote",status_code=status.HTTP_200_OK)
async def vote_post(post_id:int,body:VoteCreateSchema,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    post_query=select(PostModel).where(PostModel.id==post_id).with_for_update()
    post=(await db.execute(post_query)).scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post not found")
    vote_query=select(PostVoteModel).where(
        PostVoteModel.post_id==post_id,
        PostVoteModel.user_id==user.id
    )
    found_vote=(await db.execute(vote_query)).scalar_one_or_none()
    if body.dir==1 or body.dir==-1:
        if not found_vote:
            new_vote=PostVoteModel(user_id=user.id,post_id=post_id,dir=body.dir)
            db.add(new_vote)
            post.score+=body.dir
            message="Vote added"
        else:
            if found_vote.dir==body.dir:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="You have already voted in this direction")
            post.score+=(body.dir-found_vote.dir)
            found_vote.dir=body.dir
            message="Vote updated"
    else:
        if not found_vote:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Vote does not exist")
        post.score-= found_vote.dir
        await db.delete(found_vote)
        message="Vote removed"
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="Vote conflict, please try again")
    return{
        "message":message,"new_score":post.score
    }

@post_routes.post("/{post_id}/summarize",response_model=PostSummaryResponse,status_code=status.HTTP_200_OK)
async def summarize_post(post_id:int,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    query=select(PostModel).where(PostModel.id==post_id)
    post=(await db.execute(query)).scalar_one_or_none()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    if post.tldr:
        return {
            "post_id":post.id,
            "tldr":post.tldr,
            "ai_tags":[t.strip() for t in post.ai_tags.split(",") if t.strip()] if post.ai_tags else [],
            "cached":True
        }
    if len(post.content.strip())<100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post is too short to summarize"
        )
    
    try:
        ai_result=await generate_post_summary(title=post.title,content=post.content)
    except Exception as e:
        logger.exception("AI summarization failed for post %s",post_id)
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY,detail="AI summarization failed.Please try again later")
    post.tldr=ai_result.tldr
    post.ai_tags=", ".join(ai_result.ai_tags)
    await db.commit()
    await db.refresh(post)

    return{
        "post_id":post.id,
        "tldr":post.tldr,
        "ai_tags":ai_result.ai_tags,
        "cached":False
    }
