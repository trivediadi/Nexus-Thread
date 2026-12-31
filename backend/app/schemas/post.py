from pydantic import BaseModel,ConfigDict,Field,field_validator
from app.schemas.user import PublicUserSchema
from datetime import datetime
from typing import Literal

class PostCreateSchema(BaseModel):
    title:str=Field(...,min_length=1,max_length=255)
    content:str=Field(...,min_length=1)
    model_config=ConfigDict(str_strip_whitespace=True)


class PostResponseSchema(BaseModel):
    id:int
    title:str
    content:str
    score:int
    user_id:int
    author:PublicUserSchema
    created_at:datetime
    updated_at:datetime
    tldr:str| None=None
    ai_tags:list[str]=Field(default_factory=list)
    comment_count:int=0
    
    @field_validator("ai_tags",mode="before")
    @classmethod
    def parse_ai_tags(cls,value):
        if not value:
            return []
        if isinstance(value,str):
            return [tag.strip() for tag in value.split(",") if tag.strip()]
        return value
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