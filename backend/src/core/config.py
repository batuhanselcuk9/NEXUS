from pydantic_settings import BaseSettings
from pydantic import ConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "NexusReads API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = "nexus_super_secret_key_change_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database
    POSTGRES_USER: str = "nexus_user"
    POSTGRES_PASSWORD: str = "nexus_secret_2024"
    POSTGRES_DBSERVER: str = "localhost" # Docker uses localhost for host access
    POSTGRES_PORT: str = "5433"
    POSTGRES_DB: str = "nexusreads"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # AI
    GEMINI_API_KEY: str | None = None
    
    # External Book APIs (optional — works without key but with lower rate limits)
    GOOGLE_BOOKS_API_KEY: str | None = None
    
    @property
    def async_database_url(self) -> str:
        return f"postgresql+psycopg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_DBSERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"

    model_config = ConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=True, extra="ignore")

settings = Settings()
