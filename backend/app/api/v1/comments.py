from fastapi import APIRouter,HTTPException,Depends,status,Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.exc import IntegrityError
from app.models.comment import CommentModel
from app.models.post import PostModel
from app.models.user import UserModel
from app.schemas.comment import CommentUpdateSchema,CommentCreateSchema,CommentResponseSchema,UserCommentResponseSchema
from app.models.vote import CommentVoteModel
from app.schemas.vote import VoteCreateSchema
from app.core.database import get_db
from app.api import deps

comment_routes=APIRouter(prefix="/posts/{post_id}/comments",tags=["Comments"])
user_comment_route=APIRouter(prefix="/comments",tags=["Comments"])



@user_comment_route.get("/user/{user_id}",response_model=list[UserCommentResponseSchema],status_code=status.HTTP_200_OK)
async def profile_user_comment(user_id:int,skip:int=Query(0,ge=0),limit:int=Query(20,ge=1,le=100),db:AsyncSession=Depends(get_db)):
    user_res=await db.execute(select(UserModel).where(UserModel.id==user_id,UserModel.is_active.is_(True)))
    if not user_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="User not found")
    result=await db.execute(select(CommentModel).options(selectinload(CommentModel.post)).where(CommentModel.user_id==user_id).order_by(CommentModel.created_at.desc(),CommentModel.id.desc()).offset(skip).limit(limit))
    return result.scalars().all()



@comment_routes.post("",response_model=CommentResponseSchema,status_code=status.HTTP_201_CREATED)
async def create(post_id:int,body:CommentCreateSchema,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    result=await db.execute(select(PostModel).where(PostModel.id==post_id))
    post=result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post Not Found")
    
    if body.parent_id is not None:
        parent_res=await db.execute(select(CommentModel).where(CommentModel.id==body.parent_id))
        parent_comment=parent_res.scalar_one_or_none()
        if not parent_comment or parent_comment.post_id!=post_id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Parent comment not found on this post")
    new_comment=CommentModel(content=body.content,post_id=post_id,user_id=user.id,parent_id=body.parent_id)
    db.add(new_comment)
    await db.commit()
    query=(select(CommentModel).options(selectinload(CommentModel.author)).where(CommentModel.id==new_comment.id))
    fresh_res=await db.execute(query)
    res=fresh_res.scalar_one()
    return CommentResponseSchema(
        id=res.id,
        content=res.content,
        score=res.score,
        user_id=res.user_id,
        post_id=res.post_id,
        parent_id=res.parent_id,
        author=res.author,
        created_at=res.created_at,
        updated_at=res.updated_at,
        replies=[]
    )

@comment_routes.get("",response_model=list[CommentResponseSchema],status_code=status.HTTP_200_OK)
async def get_comments(post_id:int,db:AsyncSession=Depends(get_db)):
    post_res=await db.execute(select(PostModel).where(PostModel.id==post_id))
    post=post_res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Post Not found")
    
    query=(select(CommentModel).options(selectinload(CommentModel.author)).where(CommentModel.post_id==post_id).order_by(CommentModel.created_at.asc(),CommentModel.id.asc()))
    result=await db.execute(query)
    all_comments=result.scalars().all()

    comment_schemas = [
        CommentResponseSchema(
            id=c.id,
            content=c.content,
            score=c.score,
            user_id=c.user_id,
            post_id=c.post_id,
            parent_id=c.parent_id,
            author=c.author, 
            created_at=c.created_at,
            updated_at=c.updated_at,
            replies=[] 
        )
        for c in all_comments
    ]

    comment_map={c.id:c for c in comment_schemas}
    root_comments=[]

    for comment in comment_schemas:
        if comment.parent_id is None:
            root_comments.append(comment)
        else:
            parent = comment_map.get(comment.parent_id)
            if parent is not None:
                parent.replies.append(comment)
    return root_comments

@comment_routes.patch("/{comment_id}",response_model=CommentResponseSchema,status_code=status.HTTP_200_OK)
async def update_comment(post_id:int,comment_id:int,body:CommentUpdateSchema,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    query=(select(CommentModel).options(selectinload(CommentModel.author)).where(CommentModel.id==comment_id ,CommentModel.post_id==post_id))
    result=await db.execute(query)
    comment=result.scalar_one_or_none() 
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Comment not found on this post")
    if comment.user_id!=user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="You are not authorized")
    if comment.content!=body.content:
        comment.content=body.content
        await db.commit()
        await db.refresh(comment,attribute_names=["content","updated_at"])
    return CommentResponseSchema(
        id=comment.id,
        content=comment.content,
        score=comment.score,
        user_id=comment.user_id,
        post_id=comment.post_id,
        parent_id=comment.parent_id,
        author=comment.author, 
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        replies=[] 
    )

@comment_routes.delete("/{comment_id}",status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(post_id:int,comment_id:int,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    query=(select(CommentModel).where(CommentModel.id==comment_id ,CommentModel.post_id==post_id))
    result=await db.execute(query)
    comment=result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Comment not found on this post")
    if comment.user_id!=user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="You are not authorized")
    await db.delete(comment)
    await db.commit()
    return None

@comment_routes.post("/{comment_id}/vote",status_code=status.HTTP_200_OK)
async def vote_comment(post_id:int,comment_id:int,body:VoteCreateSchema,db:AsyncSession=Depends(get_db),user:UserModel=Depends(deps.is_authenticate)):
    comment_query=select(CommentModel).where(CommentModel.id==comment_id,CommentModel.post_id==post_id).with_for_update()
    comment=(await db.execute(comment_query)).scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Comment not found on this post")
    
    vote_query=select(CommentVoteModel).where(CommentVoteModel.comment_id==comment_id,CommentVoteModel.user_id==user.id)
    found_vote=(await db.execute(vote_query)).scalar_one_or_none()
    
    if body.dir==1 or body.dir==-1:
        if not found_vote:
            new_vote=CommentVoteModel(user_id=user.id,comment_id=comment_id,dir=body.dir)
            db.add(new_vote)
            comment.score+=body.dir
            message="Vote added"
        else:
            if found_vote.dir==body.dir:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="You have already voted")
            comment.score +=(body.dir -found_vote.dir)
            found_vote.dir=body.dir
            message="Vote updated"
    else:
        if not found_vote:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="Vote does not exist")
        comment.score-=found_vote.dir
        await db.delete(found_vote)
        message="Vote removed"
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="Vote conflict, please try again")
    return {"message":message,"new_score":comment.score}