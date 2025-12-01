from datetime import datetime, timedelta
from typing import Dict, Any, List
import logging

from langchain_google_genai import ChatGoogleGenerativeAI
from agents.state import FinancialState
from database.db import supabase
from services.plaid_service import plaid_service
from utils.config import settings

logger = logging.getLogger(__name__)

USE_LLM = bool(settings.GEMINI_API_KEY)

llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=settings.GEMINI_API_KEY,
    temperature=0.3,
    convert_system_message_to_human=True,
)

def fetch_financial_data(state: FinancialState) -> FinancialState:
    logger.info(f"[fetch_data] user={state['user_id']}")
    user_id = state["user_id"]
    accounts: List[Dict[str, Any]] = []
    
    plaid_items = supabase.table("plaid_items").select("*").eq("user_id", user_id).execute()
    
    for item in plaid_items.data:
        try:
            acc_data = plaid_service.get_accounts(item["access_token"])
            for acc in acc_data.get("accounts", []):
                accounts.append({
                    "name": acc.get("name"),
                    "type": acc.get("type"),
                    "subtype": acc.get("subtype"),
                    "balance": acc.get("balances", {}).get("current", 0.0),
                    "available": acc.get("balances", {}).get("available"),
                    "institution": item.get("institution_name", "Bank"),
                })
        except Exception as e:
            logger.error(f"Error fetching accounts: {e}")
    
    start_date = (datetime.utcnow() - timedelta(days=30)).date().isoformat()
    tx_res = (
        supabase.table("transactions")
        .select("*")
        .eq("user_id", user_id)
        .gte("date", start_date)
        .order("date", desc=True)
        .execute()
    )
    
    state["accounts"] = accounts
    state["transactions"] = tx_res.data or []
    state["analysis_status"] = "data_fetched"
    
    logger.info(f"Fetched {len(accounts)} accounts, {len(state['transactions'])} transactions")
    return state

def calculate_metrics(state: FinancialState) -> FinancialState:
    logger.info("[calculate_metrics]")
    
    accounts = state["accounts"]
    transactions = state["transactions"]
    
    total_assets = sum(
        a["balance"] for a in accounts
        if a.get("type") in ("depository", "investment") and a.get("balance", 0) > 0
    )
    
    total_liabilities = sum(
        a["balance"] for a in accounts
        if a.get("type") == "credit" and a.get("balance", 0) > 0
    )
    
    net_worth = total_assets - total_liabilities
    
    spending_by_category: Dict[str, float] = {}
    monthly_spending = 0.0
    monthly_income = 0.0
    
    for t in transactions:
        amt = t.get("amount", 0.0)
        cat = t.get("category", "other")
        
        if amt > 0:
            monthly_spending += amt
            spending_by_category[cat] = spending_by_category.get(cat, 0.0) + amt
        else:
            monthly_income += abs(amt)
    
    state["total_assets"] = float(total_assets)
    state["total_liabilities"] = float(total_liabilities)
    state["net_worth"] = float(net_worth)
    state["monthly_spending"] = float(monthly_spending)
    state["monthly_income"] = float(monthly_income)
    state["spending_by_category"] = spending_by_category
    state["analysis_status"] = "metrics_calculated"
    
    logger.info(f"Net worth: ${net_worth:.2f}, Spending: ${monthly_spending:.2f}")
    return state

def analyze_with_ai(state: FinancialState) -> FinancialState:
    logger.info("[ai_analysis]")
    
    if not USE_LLM:
        logger.info("No Gemini key, skipping AI")
        state["risk_alerts"] = []
        state["opportunities"] = []
        state["analysis_status"] = "ai_skipped"
        return state
    
    system_prompt = (
        "You are FinGPT, a financial planning AI. "
        "Analyze user finances and identify RISKS and OPPORTUNITIES. "
        "Be conservative and numeric."
    )
    
    user_context = f"""
Net Worth: ${state['net_worth']:.2f}
Assets: ${state['total_assets']:.2f}
Liabilities: ${state['total_liabilities']:.2f}
Monthly Income: ${state['monthly_income']:.2f}
Monthly Spending: ${state['monthly_spending']:.2f}
Net: ${state['monthly_income'] - state['monthly_spending']:.2f}

Spending by category:
{chr(10).join(f"- {cat}: ${amt:.2f}" for cat, amt in state['spending_by_category'].items())}

Return 3-6 bullet points. Start each with "RISK:" or "OPPORTUNITY:".
"""
    
    try:
        response = llm.invoke([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_context},
        ])
        
        ai_text = response.content
        logger.info("Gemini analysis complete")
        
        state["risk_alerts"] = parse_risks_from_ai(ai_text)
        state["opportunities"] = parse_opportunities_from_ai(ai_text)
        state["analysis_status"] = "ai_analyzed"
        
    except Exception as e:
        logger.error(f"AI error: {e}")
        state["risk_alerts"] = []
        state["opportunities"] = []
        state["analysis_status"] = "ai_failed"
    
    return state

def generate_insights(state: FinancialState) -> FinancialState:
    logger.info("[generate_insights]")
    
    insights: List[Dict[str, Any]] = []
    user_id = state["user_id"]
    
    insights.append({
        "user_id": user_id,
        "title": "💰 Net Worth Overview",
        "description": f"Your net worth is ${state['net_worth']:.2f} (Assets: ${state['total_assets']:.2f}, Liabilities: ${state['total_liabilities']:.2f}).",
        "insight_type": "summary",
        "priority": "low",
        "read": False,
    })
    
    cash_flow = state["monthly_income"] - state["monthly_spending"]
    if cash_flow < 0:
        insights.append({
            "user_id": user_id,
            "title": "⚠️ Negative Cash Flow",
            "description": f"You're spending ${abs(cash_flow):.2f} more than you earn monthly. Reduce expenses.",
            "insight_type": "risk",
            "priority": "high",
            "read": False,
        })
    else:
        insights.append({
            "user_id": user_id,
            "title": "✅ Positive Cash Flow",
            "description": f"You save ${cash_flow:.2f}/month. Consider investing this.",
            "insight_type": "opportunity",
            "priority": "medium",
            "read": False,
        })
    
    if state["monthly_spending"] > 0:
        months_covered = (state["total_assets"] - state["total_liabilities"]) / state["monthly_spending"]
    else:
        months_covered = 0
    
    if months_covered < 3:
        insights.append({
            "user_id": user_id,
            "title": "⚠️ Low Emergency Fund",
            "description": f"Your savings cover {months_covered:.1f} months. Aim for 3-6 months.",
            "insight_type": "risk",
            "priority": "high",
            "read": False,
        })
    elif months_covered >= 6:
        insights.append({
            "user_id": user_id,
            "title": "💪 Strong Emergency Fund",
            "description": f"Your savings cover {months_covered:.1f} months. Well done!",
            "insight_type": "tip",
            "priority": "low",
            "read": False,
        })
    
    if state["spending_by_category"]:
        top_cat, top_amt = max(state["spending_by_category"].items(), key=lambda x: x[1])
        pct = (top_amt / state["monthly_spending"] * 100) if state["monthly_spending"] > 0 else 0
        
        insights.append({
            "user_id": user_id,
            "title": f"📊 Top Spending: {top_cat.title()}",
            "description": f"You spent ${top_amt:.2f} on {top_cat} ({pct:.1f}% of total).",
            "insight_type": "tip",
            "priority": "low",
            "read": False,
        })
    
    for risk in state["risk_alerts"]:
        insights.append({
            "user_id": user_id,
            "title": risk.get("title", "Risk"),
            "description": risk.get("description", ""),
            "insight_type": "risk",
            "priority": "high",
            "read": False,
        })
    
    for opp in state["opportunities"]:
        insights.append({
            "user_id": user_id,
            "title": opp.get("title", "Opportunity"),
            "description": opp.get("description", ""),
            "insight_type": "opportunity",
            "priority": "medium",
            "read": False,
        })
    
    state["insights"] = insights
    state["analysis_status"] = "insights_generated"
    state["analysis_timestamp"] = datetime.utcnow().isoformat()
    
    logger.info(f"Generated {len(insights)} insights")
    return state

def save_to_database(state: FinancialState) -> FinancialState:
    logger.info("[save_to_database]")
    
    user_id = state["user_id"]
    
    try:
        supabase.table("insights").delete().eq("user_id", user_id).eq("read", False).execute()
        
        if state["insights"]:
            supabase.table("insights").insert(state["insights"]).execute()
            logger.info(f"Saved {len(state['insights'])} insights")
    
    except Exception as e:
        logger.error(f"DB save error: {e}")
    
    return state

def parse_risks_from_ai(ai_text: str) -> List[Dict[str, Any]]:
    risks = []
    for line in ai_text.splitlines():
        if line.strip().lower().startswith("risk:"):
            desc = line.split(":", 1)[1].strip() if ":" in line else line.strip()
            risks.append({
                "title": "⚠️ " + desc[:60],
                "description": desc,
            })
    return risks[:4]

def parse_opportunities_from_ai(ai_text: str) -> List[Dict[str, Any]]:
    opps = []
    for line in ai_text.splitlines():
        if line.strip().lower().startswith("opportunity:"):
            desc = line.split(":", 1)[1].strip() if ":" in line else line.strip()
            opps.append({
                "title": "💡 " + desc[:60],
                "description": desc,
            })
    return opps[:4]
