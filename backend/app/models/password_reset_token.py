from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime,ForeignKey,INTEGER,String,func
from sqlalchemy.orm import Mapped,mapped_column,relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import UserModel

class PasswordResetToken(Base):
    __tablename__="password_reset_tokens"

    id:Mapped[int]=mapped_column(INTEGER,primary_key=True,index=True)
    user_id:Mapped[int]=mapped_column(INTEGER,ForeignKey("users.id",ondelete="CASCADE"),nullable=False,index=True)
    token_hash:Mapped[str]=mapped_column(String(64),unique=True,nullable=False)
    expires_at:Mapped[datetime]=mapped_column(DateTime(timezone=True),nullable=False)
    used_at:Mapped[datetime|None]=mapped_column(DateTime(timezone=True),nullable=True)
    created_at:Mapped[datetime]=mapped_column(DateTime(timezone=True),server_default=func.now(),nullable=False)
    user:Mapped["UserModel"]=relationship("UserModel",back_populates="password_reset_tokens")

    