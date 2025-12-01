from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import date
from database.db import supabase
from api.auth import get_current_user
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class GoalCreate(BaseModel):
    title: str
    target_amount: float
    current_amount: float = 0.0
    deadline: Optional[date] = None
    category: str  # savings, debt, investment

class GoalUpdate(BaseModel):
    title: Optional[str] = None
    target_amount: Optional[float] = None
    current_amount: Optional[float] = None
    deadline: Optional[date] = None
    completed: Optional[bool] = None

class GoalResponse(BaseModel):
    id: str
    title: str
    target_amount: float
    current_amount: float
    progress_percentage: float
    deadline: Optional[str]
    category: str
    completed: bool
    created_at: str

@router.get("/", response_model=List[GoalResponse])
async def get_goals(
    current_user: dict = Depends(get_current_user),
    active_only: bool = False
):
    """Get all goals for user"""
    try:
        user_id = current_user['id']
        
        query = supabase.table('goals').select('*').eq('user_id', user_id)
        
        if active_only:
            query = query.eq('completed', False)
        
        response = query.order('created_at', desc=True).execute()
        
        # Calculate progress for each goal
        goals = []
        for goal in response.data:
            progress = (goal['current_amount'] / goal['target_amount'] * 100) if goal['target_amount'] > 0 else 0
            goals.append({
                **goal,
                'progress_percentage': round(progress, 2)
            })
        
        return goals
        
    except Exception as e:
        logger.error(f"Error fetching goals: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{goal_id}", response_model=GoalResponse)
async def get_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get single goal by ID"""
    try:
        user_id = current_user['id']
        
        response = supabase.table('goals').select('*').eq(
            'id', goal_id
        ).eq('user_id', user_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Goal not found")
        
        goal = response.data[0]
        progress = (goal['current_amount'] / goal['target_amount'] * 100) if goal['target_amount'] > 0 else 0
        
        return {
            **goal,
            'progress_percentage': round(progress, 2)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching goal: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/", response_model=GoalResponse)
async def create_goal(
    goal: GoalCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new financial goal"""
    try:
        user_id = current_user['id']
        
        new_goal = {
            'user_id': user_id,
            'title': goal.title,
            'target_amount': goal.target_amount,
            'current_amount': goal.current_amount,
            'deadline': goal.deadline.isoformat() if goal.deadline else None,
            'category': goal.category,
            'completed': False
        }
        
        response = supabase.table('goals').insert(new_goal).execute()
        
        goal_data = response.data[0]
        progress = (goal_data['current_amount'] / goal_data['target_amount'] * 100) if goal_data['target_amount'] > 0 else 0
        
        logger.info(f"Goal created for user {user_id}")
        
        return {
            **goal_data,
            'progress_percentage': round(progress, 2)
        }
        
    except Exception as e:
        logger.error(f"Error creating goal: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.patch("/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: str,
    update: GoalUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a goal"""
    try:
        user_id = current_user['id']
        
        # Verify ownership
        existing = supabase.table('goals').select('*').eq(
            'id', goal_id
        ).eq('user_id', user_id).execute()
        
        if not existing.data:
            raise HTTPException(status_code=404, detail="Goal not found")
        
        # Prepare update data
        update_data = {}
        if update.title is not None:
            update_data['title'] = update.title
        if update.target_amount is not None:
            update_data['target_amount'] = update.target_amount
        if update.current_amount is not None:
            update_data['current_amount'] = update.current_amount
        if update.deadline is not None:
            update_data['deadline'] = update.deadline.isoformat()
        if update.completed is not None:
            update_data['completed'] = update.completed
        
        response = supabase.table('goals').update(update_data).eq('id', goal_id).execute()
        
        goal_data = response.data[0]
        progress = (goal_data['current_amount'] / goal_data['target_amount'] * 100) if goal_data['target_amount'] > 0 else 0
        
        return {
            **goal_data,
            'progress_percentage': round(progress, 2)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating goal: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/add-amount")
async def add_to_goal(
    goal_id: str,
    amount: float,
    current_user: dict = Depends(get_current_user)
):
    """Add money to a goal"""
    try:
        user_id = current_user['id']
        
        # Get current goal
        response = supabase.table('goals').select('*').eq(
            'id', goal_id
        ).eq('user_id', user_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Goal not found")
        
        goal = response.data[0]
        new_amount = goal['current_amount'] + amount
        
        # Check if goal is completed
        completed = new_amount >= goal['target_amount']
        
        # Update goal
        updated = supabase.table('goals').update({
            'current_amount': new_amount,
            'completed': completed
        }).eq('id', goal_id).execute()
        
        return {
            'success': True,
            'new_amount': new_amount,
            'completed': completed,
            'message': 'Congratulations! Goal completed!' if completed else f'Added ${amount:.2f} to your goal'
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding to goal: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{goal_id}")
async def delete_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a goal"""
    try:
        user_id = current_user['id']
        
        response = supabase.table('goals').delete().eq(
            'id', goal_id
        ).eq('user_id', user_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Goal not found")
        
        return {'success': True, 'message': 'Goal deleted'}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting goal: {e}")
        raise HTTPException(status_code=500, detail=str(e))
