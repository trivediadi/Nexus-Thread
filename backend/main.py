from contextlib import asynccontextmanager
from fastapi import FastAPI,HTTPException,status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.core.config import settings
from app.core.database import Base,engine
from app.api.v1.auth import user_routes
from app.api.v1.posts import post_routes
from app.api.v1.comments import comment_routes,user_comment_route
from app.api.v1.search_ai import search_route
@asynccontextmanager
async def lifespan(app:FastAPI):
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
    
    yield
    await engine.dispose()
app=FastAPI(title="Nexus Thread",lifespan=lifespan)
dev_origins=["http://localhost:5173","http://127.0.0.1:5173"]
configured_origins=[
    origin.strip().rstrip("/") for origin in settings.FRONTEND_URL.split(",")
]
allow_origins=list(dict.fromkeys([*dev_origins,*configured_origins]))
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health",tags=["Health"])
async def health_check():
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE,detail="Database Unavailable")
    return {"status":"ok"}
    

app.include_router(user_routes)
app.include_router(post_routes)
app.include_router(comment_routes)
app.include_router(user_comment_route)
app.include_router(search_route)