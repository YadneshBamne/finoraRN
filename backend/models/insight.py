from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class InsightBase(BaseModel):
    title: str
    description: str
    insight_type: str  # risk, opportunity, tip, alert
    priority: str  # high, medium, low
    metadata: Optional[Dict[str, Any]] = None

class InsightCreate(InsightBase):
    user_id: str

class Insight(InsightBase):
    id: str
    user_id: str
    read: bool = False
    created_at: datetime
    
    class Config:
        from_attributes = True

class InsightResponse(BaseModel):
    id: str
    title: str
    description: str
    insight_type: str
    priority: str
    read: bool
    created_at: str
