from pydantic import BaseModel,EmailStr,ConfigDict,AfterValidator,Field,field_validator
from datetime import datetime
import re
from typing import Annotated
from collections.abc import Callable

PASSWORD_RULES: tuple[tuple[Callable[[str],bool],str],...]=(
    (lambda v: len(v)>=8,"at least 8 characters"),
    (lambda v: bool(re.search(r"[A-Z]",v)),"an uppercase letter"),
    (lambda v: bool(re.search(r"[a-z]",v)),"a lowercase letter"),
    (lambda v: bool(re.search(r"\d",v)),"a number"),
    (lambda v: bool(re.search(r"[^A-Za-z0-9\s]",v)),"a special character"),
)
def validate_password_strength(value:str)->str:
    if len(value.encode("utf-8"))>72:
        raise ValueError("Password must be 72 bytes or fewer.")
    missing =[label for check,label in PASSWORD_RULES if not check(value)]
    if missing:
        raise ValueError(f"Password must contain {', '.join(missing)}.")
    return value

StrongPassword=Annotated[str,AfterValidator(validate_password_strength)]
USERNAME_PATTERN = re.compile(r"^[a-z0-9_]+$")

def validate_username(value: str) -> str:
    cleaned = value.strip().lower()
    if not 3 <= len(cleaned) <= 50:
        raise ValueError("Username must be between 3 and 50 characters.")
    if not USERNAME_PATTERN.match(cleaned):
        raise ValueError("Username can only contain letters, numbers, and underscores.")
    return cleaned

NormalizedUsername = Annotated[str, AfterValidator(validate_username)]

class UserSchema(BaseModel):
    name:str | None=Field(default=None,max_length=100)
    username: NormalizedUsername
    email:EmailStr
    password:StrongPassword

    @field_validator("name",mode="before")
    @classmethod
    def normalize_name(cls,value):
        if value is None:
            return None
        if isinstance(value,str):
            cleaned=value.strip()
            return cleaned or None
        return value

class PublicUserSchema(BaseModel):
    id:int
    name:str |None=None
    username:str
    created_at:datetime
    model_config=ConfigDict(from_attributes=True)
    
class UserResponseSchema(BaseModel):
    id:int
    name:str |None=None
    username:str
    email:EmailStr
    is_active:bool
    is_superuser:bool
    created_at:datetime
    updated_at:datetime

    model_config=ConfigDict(from_attributes=True)

class UserUpdateSchema(BaseModel):
    name:str =Field(...,min_length=1,max_length=100)
    model_config=ConfigDict(str_strip_whitespace=True,extra="forbid")

class LoginSchema(BaseModel):
    username:str
    password:str

class TokenSchema(BaseModel):
    access_token:str
    token_type:str="bearer"

class ForgotPasswordSchema(BaseModel):
    email:EmailStr

class ResetPasswordSchema(BaseModel):
    token:str=Field(min_length=1)
    new_password:StrongPassword

class ChangePasswordSchema(BaseModel):
    current_password:str=Field(min_length=1)
    new_password:StrongPassword

class MessageResponseSchema(BaseModel):
    message:str
    