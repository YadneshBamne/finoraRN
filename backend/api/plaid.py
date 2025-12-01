from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import datetime, timedelta
from database.db import supabase
from services.plaid_service import plaid_service
from api.auth import get_current_user
from utils.helpers import categorize_transaction
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class LinkTokenResponse(BaseModel):
    link_token: str
    expiration: str

class ExchangeTokenRequest(BaseModel):
    public_token: str

class ExchangeTokenResponse(BaseModel):
    success: bool
    item_id: str
    message: str

@router.post("/create-link-token", response_model=LinkTokenResponse)
async def create_link_token(current_user: dict = Depends(get_current_user)):
    try:
        user_id = current_user["id"]
        user_name = current_user.get("name", "User")
        
        response = plaid_service.create_link_token(user_id, user_name)
        
        expiration = response.get("expiration")
        if isinstance(expiration, datetime):
            expiration = expiration.isoformat()
        elif hasattr(expiration, "isoformat"):
            expiration = expiration.isoformat()
        else:
            expiration = str(expiration)
        
        return {
            "link_token": response["link_token"],
            "expiration": expiration
        }
    
    except Exception as e:
        logger.error(f"Link token error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/exchange-token", response_model=ExchangeTokenResponse)
async def exchange_public_token(
    request: ExchangeTokenRequest,
    current_user: dict = Depends(get_current_user)
):
    try:
        user_id = current_user["id"]
        
        exchange_response = plaid_service.exchange_public_token(request.public_token)
        access_token = exchange_response["access_token"]
        item_id = exchange_response["item_id"]
        
        plaid_item = {
            "user_id": user_id,
            "access_token": access_token,
            "item_id": item_id,
            "institution_name": "Connected Bank"
        }
        
        supabase.table("plaid_items").insert(plaid_item).execute()
        
        logger.info(f"Plaid item connected for user {user_id}")
        
        return {
            "success": True,
            "item_id": item_id,
            "message": "Bank account connected successfully"
        }
    
    except Exception as e:
        logger.error(f"Token exchange error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sync-transactions")
async def sync_transactions(current_user: dict = Depends(get_current_user)):
    try:
        user_id = current_user["id"]
        
        plaid_items = supabase.table("plaid_items").select("*").eq("user_id", user_id).execute()
        
        if not plaid_items.data:
            raise HTTPException(status_code=404, detail="No connected accounts")
        
        total_synced = 0
        
        for item in plaid_items.data:
            access_token = item["access_token"]
            
            end_date = datetime.now().date().isoformat()
            start_date = (datetime.now() - timedelta(days=90)).date().isoformat()
            
            tx_response = plaid_service.get_transactions(access_token, start_date, end_date)
            
            transactions = tx_response.get("transactions", [])
            
            for tx in transactions:
                transaction_data = {
                    "user_id": user_id,
                    "plaid_transaction_id": tx.get("transaction_id"),
                    "merchant": tx.get("merchant_name") or tx.get("name", "Unknown"),
                    "amount": abs(tx.get("amount", 0)),
                    "date": tx.get("date"),
                    "category": categorize_transaction(tx.get("merchant_name") or tx.get("name", "")),
                    "description": tx.get("name", ""),
                }
                
                existing = supabase.table("transactions").select("*").eq(
                    "plaid_transaction_id", transaction_data["plaid_transaction_id"]
                ).execute()
                
                if not existing.data:
                    supabase.table("transactions").insert(transaction_data).execute()
                    total_synced += 1
        
        logger.info(f"Synced {total_synced} new transactions for user {user_id}")
        
        return {
            "success": True,
            "transactions_synced": total_synced,
            "message": f"Synced {total_synced} new transactions"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Sync error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/connected-accounts")
async def get_connected_accounts(current_user: dict = Depends(get_current_user)):
    try:
        user_id = current_user["id"]
        
        plaid_items = supabase.table("plaid_items").select("*").eq("user_id", user_id).execute()
        
        accounts = []
        for item in plaid_items.data:
            try:
                account_data = plaid_service.get_accounts(item["access_token"])
                for account in account_data.get("accounts", []):
                    accounts.append({
                        "id": item["id"],
                        "institution_name": item.get("institution_name"),
                        "account_name": account.get("name"),
                        "account_type": account.get("type"),
                        "balance": account.get("balances", {}).get("current"),
                        "connected_at": item.get("created_at"),
                    })
            except Exception as e:
                logger.error(f"Error fetching account: {e}")
        
        return {"accounts": accounts}
    
    except Exception as e:
        logger.error(f"Get accounts error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
