from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class GoalBase(BaseModel):
    title: str
    target_amount: float
    current_amount: float = 0.0
    deadline: Optional[date] = None
    category: str  # savings, debt, investment

class GoalCreate(GoalBase):
    user_id: str

class Goal(GoalBase):
    id: str
    user_id: str
    completed: bool = False
    created_at: datetime
    
    class Config:
        from_attributes = True

class GoalResponse(BaseModel):
    id: str
    title: str
    target_amount: float
    current_amount: float
    progress_percentage: float
    deadline: Optional[str]
    category: str
