from __future__ import annotations
from pydantic import BaseModel,ConfigDict,Field
from datetime import datetime


from app.schemas.user import PublicUserSchema

class CommentCreateSchema(BaseModel):
    content:str=Field(...,min_length=1)
    parent_id:int |None=None
    model_config=ConfigDict(str_strip_whitespace=True)

class CommentUpdateSchema(BaseModel):
    content:str=Field(...,min_length=1)
    model_config=ConfigDict(str_strip_whitespace=True)

class CommentResponseSchema(BaseModel):
    id:int 
    content:str   
    score:int
    user_id:int
    post_id:int
    parent_id:int | None=None
    author:PublicUserSchema
    created_at:datetime
    updated_at:datetime
    replies:list[CommentResponseSchema]=[]
    model_config=ConfigDict(from_attributes=True)


class CommentPostSummarySchema(BaseModel):
    id:int
    title:str
    model_config=ConfigDict(from_attributes=True)

class UserCommentResponseSchema(BaseModel):
    id:int
    content:str
    score:int
    post_id:int
    parent_id:int|None=None
    created_at:datetime
    updated_at:datetime
    post:CommentPostSummarySchema
    model_config=ConfigDict(from_attributes=True)
