from pydantic_settings import BaseSettings,SettingsConfigDict
from typing import Literal

class Settings(BaseSettings):
    model_config=SettingsConfigDict(env_file=".env",extra="ignore")
    
    DB_CONNECTION:str
    SECRET_KEY:str
    ALGORITHM:str
    ACCESS_TOKEN_EXPIRE_MINUTES: int 
    GEMINI_API_KEY: str

    #Password reset & email settigs
    FRONTEND_URL:str="http://localhost:5173"
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES:int=20

    MAIL_MODE:Literal["console","smtp"]="console"
    MAIL_USERNAME:str="" 
    MAIL_PASSWORD:str=""
    MAIL_FROM:str=""
    MAIL_FROM_NAME:str="Nexus Thread"
    MAIL_SERVER:str="smtp.gmail.com"
    MAIL_PORT:int=587
    MAIL_STARTTLS:bool=True
    MAIL_SSL_TLS:bool=False

settings=Settings()
