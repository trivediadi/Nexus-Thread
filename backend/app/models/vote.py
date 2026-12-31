from sqlalchemy import Integer,ForeignKey,CheckConstraint
from sqlalchemy.orm import Mapped,mapped_column

from app.core.database import Base

class PostVoteModel(Base):
    __tablename__="post_votes"
    __table_args__=(CheckConstraint("dir IN (1,-1)",name="ck_post_votes_dir"),)
    user_id:Mapped[int]=mapped_column(ForeignKey("users.id",ondelete="CASCADE"),primary_key=True)
    post_id:Mapped[int]=mapped_column(ForeignKey("posts.id",ondelete="CASCADE"),primary_key=True)

    dir:Mapped[int]=mapped_column(Integer,nullable=False)

class CommentVoteModel(Base):
    __tablename__="comment_votes"
    __table_args__ = (CheckConstraint("dir IN (1, -1)", name="ck_comment_votes_dir"),)
    user_id:Mapped[int]=mapped_column(ForeignKey("users.id",ondelete="CASCADE"),primary_key=True)
    comment_id:Mapped[int]=mapped_column(ForeignKey("comments.id",ondelete="CASCADE"),primary_key=True)

    dir:Mapped[int]=mapped_column(Integer,nullable=False)