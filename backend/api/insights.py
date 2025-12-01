from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import logging

from api.auth import get_current_user
from agents.graph import run_analysis
from database.db import supabase

logger = logging.getLogger(__name__)

router = APIRouter()

class InsightResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str
    insight_type: str
    priority: str
    read: bool
    created_at: datetime | None = None

class GenerateResponse(BaseModel):
    status: str
    insights_generated: int
    message: str

@router.get("/", response_model=List[InsightResponse])
async def get_insights(
    current_user: dict = Depends(get_current_user),
    unread_only: bool = False
):
    try:
        user_id = current_user["id"]
        query = supabase.table("insights").select("*").eq("user_id", user_id)
        
        if unread_only:
            query = query.eq("read", False)
        
        res = query.order("created_at", desc=True).execute()
        return res.data
    
    except Exception as e:
        logger.error(f"get_insights error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate-sync", response_model=GenerateResponse)
async def generate_insights_sync(current_user: dict = Depends(get_current_user)):
    try:
        user_id = current_user["id"]
        user_name = current_user.get("name", "User")
        
        logger.info(f"Starting AI analysis for {user_id}")
        
        result = run_analysis(user_id=user_id, user_name=user_name)
        
        message = (
            f"✅ Generated {result['insights_generated']} insights"
            if result["insights_generated"] > 0
            else "⚠️ No insights (not enough data)"
        )
        
        return GenerateResponse(
            status="success",
            insights_generated=result["insights_generated"],
            message=message,
        )
    
    except Exception as e:
        logger.error(f"generate error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.patch("/{insight_id}/mark-read")
async def mark_read(
    insight_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        user_id = current_user["id"]
        res = (
            supabase.table("insights")
            .update({"read": True})
            .eq("id", insight_id)
            .eq("user_id", user_id)
            .execute()
        )
        
        if not res.data:
            raise HTTPException(status_code=404, detail="Not found")
        
        return {"success": True}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"mark_read error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/mark-all-read")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    try:
        user_id = current_user["id"]
        supabase.table("insights").update({"read": True}).eq("user_id", user_id).execute()
        return {"success": True}
    
    except Exception as e:
        logger.error(f"mark_all_read error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{insight_id}")
async def delete_insight(
    insight_id: str,
    current_user: dict = Depends(get_current_user)
):
    try:
        user_id = current_user["id"]
        res = (
            supabase.table("insights")
            .delete()
            .eq("id", insight_id)
            .eq("user_id", user_id)
            .execute()
        )
        
        if not res.data:
            raise HTTPException(status_code=404, detail="Not found")
        
        return {"success": True}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"delete error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
