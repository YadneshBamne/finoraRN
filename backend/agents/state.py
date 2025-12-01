from typing import TypedDict, List, Dict, Any

class FinancialState(TypedDict):
    user_id: str
    user_name: str
    accounts: List[Dict[str, Any]]
    transactions: List[Dict[str, Any]]
    total_assets: float
    total_liabilities: float
    net_worth: float
    monthly_spending: float
    monthly_income: float
    spending_by_category: Dict[str, float]
    risk_alerts: List[Dict[str, Any]]
    opportunities: List[Dict[str, Any]]
    insights: List[Dict[str, Any]]
    analysis_timestamp: str
    analysis_status: str
