from supabase import create_client, Client
from utils.config import settings
from typing import Optional
import logging

logger = logging.getLogger(__name__)

class Database:
    _instance: Optional[Client] = None
    
    @classmethod
    def get_client(cls) -> Client:
        """Singleton pattern for Supabase client"""
        if cls._instance is None:
            cls._instance = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_KEY
            )
            logger.info("Supabase client initialized")
        return cls._instance
    
    @classmethod
    def get_service_client(cls) -> Client:
        """Service role client for admin operations"""
        return create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_KEY or settings.SUPABASE_KEY
        )

# Initialize database
supabase = Database.get_client()
