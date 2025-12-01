import sys
sys.path.append(".")

from database.db import supabase
from agents.graph import run_analysis

def main():
    print("="*60)
    print("🤖 Testing LangGraph + Gemini")
    print("="*60)
    
    res = supabase.table("users").select("*").limit(1).execute()
    if not res.data:
        print("❌ No users. Register first.")
        return
    
    user = res.data[0]
    user_id = user["id"]
    
    print(f"\n✅ User: {user.get('email')}")
    print("\n🚀 Running analysis...\n")
    
    result = run_analysis(user_id=user_id, user_name=user.get("name", "User"))
    
    print("="*60)
    print("✅ COMPLETE")
    print("="*60)
    print(f"\nInsights: {result['insights_generated']}")
    print(f"Net worth: ${result['net_worth']:.2f}")
    print(f"Spending: ${result['monthly_spending']:.2f}")
    
    if result["insights_generated"] > 0:
        print("\n📊 Top insights:\n")
        for i, ins in enumerate(result["insights"][:5], 1):
            print(f"{i}. {ins['title']}")
            print(f"   {ins['description']}\n")

if __name__ == "__main__":
    main()
