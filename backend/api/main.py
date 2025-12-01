from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import auth, plaid, transactions, insights, goals
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

app = FastAPI(
    title="Financial Coach API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(plaid.router, prefix="/api/plaid", tags=["Plaid"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["Transactions"])
app.include_router(insights.router, prefix="/api/insights", tags=["Insights"])
app.include_router(goals.router, prefix="/api/goals", tags=["Goals"])

@app.get("/")
def root():
    return {"message": "Financial Coach API", "status": "running"}

@app.get("/health")
def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
