from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime, timedelta
from database.db import supabase
from api.auth import get_current_user
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class TransactionCreate(BaseModel):
    merchant: str
    amount: float
    date: str
    category: str
    description: str = ""

@router.get("/")
async def get_transactions(
    current_user: dict = Depends(get_current_user),
    limit: int = 100
):
    """Return recent transactions for the user."""
    try:
        user_id = current_user["id"]

        res = (
            supabase.table("transactions")
            .select("*")
            .eq("user_id", user_id)
            .order("date", desc=True)
            .limit(limit)
            .execute()
        )

        return res.data

    except Exception as e:
        logger.error(f"Error fetching transactions: {e}")
        raise HTTPException(status_code=500, detail="Error fetching transactions")

@router.post("/")
async def create_transaction(
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a manual transaction."""
    try:
        user_id = current_user["id"]

        tx = {
            "user_id": user_id,
            "merchant": transaction.merchant,
            "amount": transaction.amount,
            "date": transaction.date,
            "category": transaction.category,
            "description": transaction.description,
        }

        res = supabase.table("transactions").insert(tx).execute()
        return res.data[0]

    except Exception as e:
        logger.error(f"Error creating transaction: {e}")
        raise HTTPException(status_code=500, detail="Error creating transaction")

@router.get("/summary")
async def get_summary(
    current_user: dict = Depends(get_current_user),
    days: int = 30
):
    """Return spending/income summary for last N days."""
    try:
        user_id = current_user["id"]
        start_date = (datetime.utcnow() - timedelta(days=days)).date().isoformat()

        res = (
            supabase.table("transactions")
            .select("*")
            .eq("user_id", user_id)
            .gte("date", start_date)
            .execute()
        )

        txs = res.data or []
        total_spent = sum(t["amount"] for t in txs if t["amount"] > 0)
        total_income = sum(abs(t["amount"]) for t in txs if t["amount"] < 0)

        return {
            "total_spent": total_spent,
            "total_income": total_income,
            "net": total_income - total_spent,
            "transaction_count": len(txs),
        }

    except Exception as e:
        logger.error(f"Error fetching summary: {e}")
        raise HTTPException(status_code=500, detail="Error fetching summary")

@router.get("/category-breakdown")
async def get_category_breakdown(
    current_user: dict = Depends(get_current_user),
    days: int = 30
):
    """Return spending by category for last N days."""
    try:
        user_id = current_user["id"]
        start_date = (datetime.utcnow() - timedelta(days=days)).date().isoformat()

        res = (
            supabase.table("transactions")
            .select("*")
            .eq("user_id", user_id)
            .gte("date", start_date)
            .execute()
        )

        txs = res.data or []
        categories = {}

        for t in txs:
            amt = t["amount"]
            if amt <= 0:
                continue  # ignore income for breakdown
            cat = t.get("category") or "other"
            categories[cat] = categories.get(cat, 0) + amt

        return {"categories": categories}

    except Exception as e:
        logger.error(f"Error fetching category breakdown: {e}")
        raise HTTPException(status_code=500, detail="Error fetching category breakdown")
