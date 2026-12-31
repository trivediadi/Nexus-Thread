import html
import logging

from fastapi_mail import ConnectionConfig,FastMail,MessageSchema,MessageType
from app.core.config import settings

logger=logging.getLogger("uvicorn.error")

def _build_mail_client()->FastMail:
    if not (settings.MAIL_USERNAME and settings.MAIL_PASSWORD and settings.MAIL_FROM):
        raise ValueError("SMTP mode requires MAIL_USERNAME, MAIL_PASSWORD and MAIL_FROM to be set.")
    conf =ConnectionConfig(
        MAIL_USERNAME=settings.MAIL_USERNAME,
        MAIL_PASSWORD=settings.MAIL_PASSWORD,
        MAIL_FROM=settings.MAIL_FROM,
        MAIL_FROM_NAME=settings.MAIL_FROM_NAME,
        MAIL_PORT=settings.MAIL_PORT,
        MAIL_SERVER=settings.MAIL_SERVER,
        MAIL_STARTTLS=settings.MAIL_STARTTLS,
        MAIL_SSL_TLS=settings.MAIL_SSL_TLS,
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True
    )
    return FastMail(conf)

async def send_password_reset_email(to_email:str,reset_url:str):
    if settings.MAIL_MODE=="console":
        logger.info("[Console Email] Password reset email to %s: %s",to_email,reset_url)
        return
    safe_url=html.escape(reset_url,quote=True)
    html_body=f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.5; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">Reset your Nexus Thread password</h2>
      <p>We received a request to reset your password. This link expires in {settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES} minutes.</p>
      <p style="margin: 24px 0;">
        <a href="{safe_url}" style="background: #0284c7; color: #ffffff; padding: 10px 20px; border-radius: 9999px; text-decoration: none; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 13px; color: #475569;">If the button doesn't work, copy this link into your browser:<br>{safe_url}</p>
      <p style="font-size: 12px; color: #64748b;">If you didn't request this, you can safely ignore this email.</p>
    </div>
    """
    message=MessageSchema(
        subject="Reset your Nexus Thread password",
        recipients=[to_email],
        body=html_body,
        subtype=MessageType.html)
    try:
        mail_client=_build_mail_client()
        await mail_client.send_message(message)
    except Exception:
        logger.exception("Failed to send password reset email to %s",to_email)