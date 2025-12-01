from langgraph.graph import StateGraph, END
from agents.state import FinancialState
from agents.nodes import (
    fetch_financial_data,
    calculate_metrics,
    analyze_with_ai,
    generate_insights,
    save_to_database,
)
import logging

logger = logging.getLogger(__name__)

def create_financial_graph():
    graph = StateGraph(FinancialState)
    
    graph.add_node("fetch_data", fetch_financial_data)
    graph.add_node("calculate_metrics", calculate_metrics)
    graph.add_node("ai_analysis", analyze_with_ai)
    graph.add_node("generate_insights", generate_insights)
    graph.add_node("save_to_db", save_to_database)
    
    graph.set_entry_point("fetch_data")
    graph.add_edge("fetch_data", "calculate_metrics")
    graph.add_edge("calculate_metrics", "ai_analysis")
    graph.add_edge("ai_analysis", "generate_insights")
    graph.add_edge("generate_insights", "save_to_db")
    graph.add_edge("save_to_db", END)
    
    app = graph.compile()
    logger.info("LangGraph compiled")
    return app

financial_graph = create_financial_graph()

def run_analysis(user_id: str, user_name: str = "User") -> dict:
    logger.info(f"Starting analysis for {user_id}")
    
    initial_state: FinancialState = {
        "user_id": user_id,
        "user_name": user_name,
        "accounts": [],
        "transactions": [],
        "total_assets": 0.0,
        "total_liabilities": 0.0,
        "net_worth": 0.0,
        "monthly_spending": 0.0,
        "monthly_income": 0.0,
        "spending_by_category": {},
        "risk_alerts": [],
        "opportunities": [],
        "insights": [],
        "analysis_timestamp": "",
        "analysis_status": "starting",
    }
    
    result = financial_graph.invoke(initial_state)
    
    logger.info(f"Analysis complete: {len(result['insights'])} insights")
    
    return {
        "status": "success",
        "insights_generated": len(result["insights"]),
        "insights": result["insights"],
        "net_worth": result["net_worth"],
        "monthly_spending": result["monthly_spending"],
    }
