from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class TransactionBase(BaseModel):
    merchant: str
    amount: float
    category: Optional[str] = None
    date: date
    description: Optional[str] = None

class TransactionCreate(TransactionBase):
    user_id: str
    plaid_transaction_id: Optional[str] = None

class Transaction(TransactionBase):
    id: str
    user_id: str
    plaid_transaction_id: Optional[str] = None
    pending: bool = False
    created_at: datetime
    
    class Config:
        from_attributes = True

class TransactionResponse(BaseModel):
    id: str
    merchant: str
    amount: float
    category: str
    date: str
    description: Optional[str]
