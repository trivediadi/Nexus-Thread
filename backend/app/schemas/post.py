from pydantic import BaseModel,ConfigDict
from app.schemas.user import PublicUserSchema
from datetime import datetime
from typing import Literal

class PostCreateSchema(BaseModel):
    title:str
    content:str


class PostResponseSchema(BaseModel):
    id:int
    title:str
    content:str
    score:int
    user_id:int
    author:PublicUserSchema
    created_at:datetime
    updated_at:datetime
    model_config=ConfigDict(from_attributes=True)
class PostSummaryResponse(BaseModel):
    post_id:int
    tldr:str
    ai_tags:list[str]
    cached:bool
class AISearchResponse(BaseModel):
    query:str
    source_type:str
    answer:str
    recommended_posts:list[PostResponseSchema]=[]
    web_sources:list[str]=[]

class VotedPostResponseSchema(PostResponseSchema):
    user_vote: Literal[1, -1]