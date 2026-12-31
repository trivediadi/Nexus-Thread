#routing and controller
import hashlib
import secrets
from fastapi import APIRouter,Depends,status,HTTPException,BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime,timezone,timedelta
from sqlalchemy import select,update,func
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.models.password_reset_token import PasswordResetToken
from app.services.email_service import send_password_reset_email
from app.schemas.user import(
    UserSchema,
    UserUpdateSchema,
    LoginSchema,
    UserResponseSchema,
    PublicUserSchema,
    TokenSchema,
    ChangePasswordSchema,
    ForgotPasswordSchema,
    ResetPasswordSchema,
    MessageResponseSchema
)
from app.api import deps
from app.core.database import get_db
from app.models.user import UserModel
from app.core.security import verify_password,get_password_hash,create_access_token
user_routes=APIRouter(prefix="/user")

@user_routes.post("/register",response_model=UserResponseSchema,status_code=status.HTTP_201_CREATED)
async def register(body:UserSchema,db:AsyncSession=Depends(get_db)):
    normalized_email=body.email.strip().lower()
    is_user=await db.execute(select(UserModel).where(UserModel.username==body.username))
    if is_user.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="Username is already taken.")
    is_email=await db.execute(select(UserModel).where(func.lower(UserModel.email)==normalized_email))
    if is_email.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail="Email is already registered.")
    hash_pwd=get_password_hash(body.password)
    new_user=UserModel(
        name=body.name,
        username=body.username,
        hash_password=hash_pwd,
        email=normalized_email
    )
    db.add(new_user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email is already registered."
        )
    await db.refresh(new_user)

    return new_user

@user_routes.post("/login",response_model=TokenSchema,status_code=status.HTTP_200_OK)
async def login(body:LoginSchema,db:AsyncSession=Depends(get_db)):
    normalized_username=body.username.strip().lower()
    result=await db.execute(select(UserModel).where(UserModel.username==normalized_username))
    user=result.scalar_one_or_none()
    if not user or not verify_password(body.password,user.hash_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail="Inactive User")
    token=create_access_token(data={"sub":str(user.id)})
    return {"access_token":token,
            "token_type":"bearer"}


@user_routes.get("/is_auth",response_model=UserResponseSchema,status_code=status.HTTP_200_OK)
async def is_auth(current_user:UserModel=Depends(deps.is_authenticate)):
    return current_user

@user_routes.patch("/me",response_model=UserResponseSchema,status_code=status.HTTP_200_OK)
async def update_me(body:UserUpdateSchema,user:UserModel=Depends(deps.is_authenticate),db:AsyncSession=Depends(get_db)):
    if user.name!=body.name:
        user.name=body.name
        await db.commit()
        await db.refresh(user)
    return user
    


@user_routes.get("/{user_id}",response_model=PublicUserSchema,status_code=status.HTTP_200_OK)
async def get_public_profile(user_id:int,db:AsyncSession=Depends(get_db),):
    result=await db.execute(select(UserModel).where(UserModel.id==user_id,UserModel.is_active.is_(True)))
    user=result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail="User not found")
    return user






def _hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

@user_routes.post("/forgot-password",response_model=MessageResponseSchema,status_code=status.HTTP_200_OK)
async def forget_password(body:ForgotPasswordSchema,background_tasks:BackgroundTasks,db:AsyncSession=Depends(get_db)):
    normalized_email=body.email.strip().lower()
    result=await db.execute(select(UserModel).where(func.lower(UserModel.email)==normalized_email))
    user=result.scalar_one_or_none()
    if user and user.is_active:
        now=datetime.now(timezone.utc)
        await db.execute(
            update(PasswordResetToken).where(PasswordResetToken.user_id==user.id,PasswordResetToken.used_at.is_(None)).values(used_at=now))
        raw_token=secrets.token_urlsafe(32)
        expires_at=now+timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES)
        db.add(PasswordResetToken(user_id=user.id,token_hash=_hash_reset_token(raw_token),expires_at=expires_at))
        await db.commit()
        primary_frontend_url = settings.FRONTEND_URL.split(",")[0].strip().rstrip("/")
        reset_url = f"{primary_frontend_url}/reset-password?token={raw_token}"
        background_tasks.add_task(send_password_reset_email, user.email, reset_url)

    return {
        "message": "If an account with that email exists, a password reset link has been sent."
    }

@user_routes.post("/reset-password",response_model=MessageResponseSchema,status_code=status.HTTP_200_OK)
async def reset_password(body:ResetPasswordSchema,db:AsyncSession=Depends(get_db)):
    now=datetime.now(timezone.utc)
    token_hash=_hash_reset_token(body.token)
    result=await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token_hash==token_hash,PasswordResetToken.used_at.is_(None),PasswordResetToken.expires_at>now).with_for_update()
    )
    reset_row=result.scalar_one_or_none()
    if not reset_row:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset link."
        )
    user=await db.get(UserModel,reset_row.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset link."
        )
    user.hash_password=get_password_hash(body.new_password)
    await db.execute(update(PasswordResetToken).where(PasswordResetToken.user_id==user.id,PasswordResetToken.used_at.is_(None)).values(used_at=now))
    await db.commit()
    return {"message":"Password has been reset. You can log in with your new password."}

@user_routes.patch(
    "/change-password",
    response_model=MessageResponseSchema,
    status_code=status.HTTP_200_OK,
)
async def change_password(
    body: ChangePasswordSchema,
    current_user: UserModel = Depends(deps.is_authenticate),
    db: AsyncSession = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.hash_password):
        # Return 400 (not 401) so frontend client.js doesn't auto-logout the session
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if verify_password(body.new_password, current_user.hash_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    current_user.hash_password = get_password_hash(body.new_password)

    now = datetime.now(timezone.utc)
    await db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == current_user.id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    await db.commit()

    return {"message": "Password updated successfully."}


    

