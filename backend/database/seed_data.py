from datetime import datetime, timedelta
import random
from database.db import supabase
from utils.helpers import categorize_transaction

class SeedData:
    """Generate demo data for testing"""
    
    MERCHANTS = {
        "food": ["Starbucks", "McDonald's", "Whole Foods", "Local Cafe", "Pizza Hut"],
        "transport": ["Uber", "Shell Gas", "Parking Meter", "Metro Card"],
        "shopping": ["Amazon", "Target", "Best Buy", "Nike Store"],
        "entertainment": ["Netflix", "Spotify", "AMC Theatres", "Steam"],
        "bills": ["Electric Company", "Internet Provider", "Phone Bill"]
    }
    
    @staticmethod
    def create_demo_user(email: str, name: str) -> dict:
        """Create a demo user"""
        try:
            response = supabase.table('users').insert({
                'email': email,
                'name': name,
                'onboarding_completed': True,
                'created_at': datetime.now().isoformat()
            }).execute()
            return response.data[0] if response.data else None
        except Exception as e:
            print(f"Error creating user: {e}")
            return None
    
    @staticmethod
    def generate_transactions(user_id: str, days: int = 90, count: int = 100):
        """Generate realistic transaction history"""
        transactions = []
        end_date = datetime.now()
        
        for _ in range(count):
            # Random date within range
            random_days = random.randint(0, days)
            trans_date = end_date - timedelta(days=random_days)
            
            # Random category and merchant
            category = random.choice(list(SeedData.MERCHANTS.keys()))
            merchant = random.choice(SeedData.MERCHANTS[category])
            
            # Random amount based on category
            amount_ranges = {
                "food": (5, 50),
                "transport": (10, 40),
                "shopping": (20, 200),
                "entertainment": (10, 30),
                "bills": (50, 150)
            }
            
            min_amt, max_amt = amount_ranges.get(category, (10, 100))
            amount = round(random.uniform(min_amt, max_amt), 2)
            
            transactions.append({
                'user_id': user_id,
                'merchant': merchant,
                'amount': amount,
                'category': category,
                'date': trans_date.isoformat(),
                'description': f"Purchase at {merchant}",
                'pending': False
            })
        
        # Sort by date
        transactions.sort(key=lambda x: x['date'], reverse=True)
        
        # Insert into database
        try:
            response = supabase.table('transactions').insert(transactions).execute()
            print(f"✅ Generated {len(transactions)} transactions for user {user_id}")
            return response.data
        except Exception as e:
            print(f"Error inserting transactions: {e}")
            return []
    
    @staticmethod
    def create_demo_goals(user_id: str):
        """Create sample financial goals"""
        goals = [
            {
                'user_id': user_id,
                'title': 'Emergency Fund',
                'target_amount': 5000.00,
                'current_amount': 1200.00,
                'deadline': (datetime.now() + timedelta(days=180)).isoformat(),
                'category': 'savings'
            },
            {
                'user_id': user_id,
                'title': 'Pay Off Credit Card',
                'target_amount': 3000.00,
                'current_amount': 1500.00,
                'deadline': (datetime.now() + timedelta(days=120)).isoformat(),
                'category': 'debt'
            }
        ]
        
        try:
            response = supabase.table('goals').insert(goals).execute()
            print(f"✅ Created {len(goals)} goals for user {user_id}")
            return response.data
        except Exception as e:
            print(f"Error creating goals: {e}")
            return []

# Run seeding if executed directly
if __name__ == "__main__":
    # Create demo user
    user = SeedData.create_demo_user(
        email="demo@financialcoach.com",
        name="Demo User"
    )
    
    if user:
        user_id = user['id']
        SeedData.generate_transactions(user_id, days=90, count=150)
        SeedData.create_demo_goals(user_id)
        print("🎉 Demo data seeded successfully!")
