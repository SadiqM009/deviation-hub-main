import httpx # Added for custom SSL handling
from datetime import datetime, timezone
from typing import List, Optional
import os

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, String, Float, DateTime, ForeignKey, Integer
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from dotenv import load_dotenv

# --- ADD THESE LANGCHAIN IMPORTS ---
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage

# Load environment variables
load_dotenv()

CUSTOM_API_KEY = os.getenv("CUSTOM_API_KEY")
CUSTOM_API_BASE = os.getenv("CUSTOM_API_BASE")

# =====================================================================
# --- INTERNAL BANKING POLICIES (KNOWLEDGE BASE) ---
# =====================================================================
POLICY_CIRCULAR_402 = """
--- BANKING POLICY: CIRCULAR 402 - FEE MANAGEMENT ---
1. Base Limits: Branch Managers may waive up to $100 in standard fees without escalation.
2. Tier 1 Escalation: Waivers between $101 and $500 require a minimum Total Relationship Value (TRV) of $100,000 and Operations Manager approval.
3. Tier 2 Escalation: Waivers exceeding $500 require a TRV of $1,000,000+ and Regional Head approval.
4. Frequency: Maximum of 3 fee waivers allowed per customer per rolling 12-month period.
5. Hard Exclusions: Zero fee waivers permitted for accounts currently in default, delinquent over 30 days, or under active AML (Anti-Money Laundering) investigation.
-----------------------------------------------------
"""

# --- 1. DATABASE SETUP (SQLAlchemy) ---
SQLALCHEMY_DATABASE_URL = "sqlite:///./deviations.db"  # Use PostgreSQL in production
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- 2. SQLALCHEMY MODELS (The Immutable Ledger) ---
class DBDeviationRequest(Base):
    __tablename__ = "deviation_requests"
    id = Column(String, primary_key=True, index=True)
    customer_id = Column(String, index=True)
    deviation_type = Column(String)
    amount = Column(Float)
    context = Column(String)
    justification = Column(String, nullable=True)
    status = Column(String, default="Pending Level 1 Review")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

class DBAuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    request_id = Column(String, ForeignKey("deviation_requests.id"))
    action = Column(String)  # e.g., "Created", "Approved", "Risk Check Run"
    actor = Column(String)   # e.g., "Relationship Manager", "Risk System"
    details = Column(String)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

Base.metadata.create_all(bind=engine)

# --- 3. PYDANTIC SCHEMAS (Data Validation) ---
class DeviationCreate(BaseModel):
    customer_id: str
    deviation_type: str
    amount: float
    context: str
    justification: Optional[str] = None

class DeviationResponse(DeviationCreate):
    id: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class ActionPayload(BaseModel):
    action: str  # "Approve", "Reject", "Request Info"
    actor: str   # e.g., "jdoe_risk_mgr"
    comments: str

# --- 4. FASTAPI APP & CORS SETUP ---
app = FastAPI(title="Deviation Orchestrator API")

# Allow React frontend to communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- 5. LLM HELPER FUNCTION (LANGCHAIN WITH HTTPX) ---

# Create a global HTTP client that ignores SSL verification (crucial for corporate gateways)
http_client = httpx.Client(verify=False)

def call_ai(prompt: str, system_role: str, model_name: str):
    """LLM wrapper using LangChain to connect to custom enterprise endpoints."""
    try:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        base_url = os.getenv("CUSTOM_API_BASE", "https://genailab.tcs.in")

        # Initialize the LangChain ChatOpenAI client
        llm = ChatOpenAI(
            base_url=base_url,
            model=model_name,  # Fixed: Was previously hardcoded
            api_key=api_key,
            http_client=http_client,
            temperature=0.1
        )
        
        messages = [
            SystemMessage(content=system_role),
            HumanMessage(content=prompt)
        ]
        
        response = llm.invoke(messages)
        return response.content
        
    except Exception as e:
        print(f"LLM Error Details: {str(e)}")
        return f"[AI Error]: Failed to connect to gateway. {str(e)}"

# --- 6. API ENDPOINTS ---

@app.post("/api/draft-justification")
def draft_justification(req: DeviationCreate, model_name: str = Query("azure/genailab-maas-gpt-4.1")):
    """AI Touchpoint 1: Auto-drafts regulator-friendly justification USING the policy."""
    
    # Injecting the policy into the System Prompt
    system_prompt = f"""You are a banking compliance assistant. Draft a concise, professional 3-sentence justification for a policy deviation based on the context. 
    You MUST adhere to the following internal policy rules. If the request violates these rules, state that it requires an exception in your justification.
    
    {POLICY_CIRCULAR_402}
    """
    
    user_prompt = f"Type: {req.deviation_type}. Amount: ${req.amount}. Context: {req.context}."
    
    draft = call_ai(user_prompt, system_prompt, model_name)
    return {"draft_justification": draft}

@app.post("/api/requests", response_model=DeviationResponse)
def create_request(req: DeviationCreate, db: Session = Depends(get_db)):
    """Creates a new deviation request and logs it."""
    request_count = db.query(DBDeviationRequest).count()
    new_id = f"REQ-{1000 + request_count}"
    
    db_req = DBDeviationRequest(
        id=new_id,
        customer_id=req.customer_id,
        deviation_type=req.deviation_type,
        amount=req.amount,
        context=req.context,
        justification=req.justification,
        status="Pending Level 1 Review"
    )
    db.add(db_req)
    
    db_log = DBAuditLog(
        request_id=new_id,
        action="Created",
        actor="Relationship Manager",
        details=f"Initiated {req.deviation_type} for ${req.amount}"
    )
    db.add(db_log)
    
    db.commit()
    db.refresh(db_req)
    return db_req

@app.get("/api/requests", response_model=List[DeviationResponse])
def get_all_requests(db: Session = Depends(get_db)):
    """Fetches all requests for the Manager Dashboard."""
    return db.query(DBDeviationRequest).all()

@app.post("/api/evaluate")
def evaluate_risk(req_id: str, model_name: str = Query("azure/genailab-maas-gpt-4.1"), db: Session = Depends(get_db)):
    """AI Touchpoint 2: Runs strict Zero-Trust pre-checks against the banking policy."""
    req = db.query(DBDeviationRequest).filter(DBDeviationRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # --- UPDATED STRICT SYSTEM PROMPT ---
    system_prompt = f"""You are a strict Bank Risk & Compliance Analyst AI. 
    Review this deviation request against Circular 402. You operate on a "Zero Trust" basis. 
    If a required fact is NOT explicitly stated in the context or justification, you MUST flag it as a violation.

    Analyze the request and output your findings. If the following elements are missing, you MUST use these exact formats for your red flags:

    - **Missing TRV Requirement:** If the waiver is >$100 and the Total Relationship Value (TRV) is not explicitly documented, state: "The deviation does not confirm or document the customer's Total Relationship Value (TRV); per policy, a waiver of this amount requires a minimum TRV. Absence of this verification is a direct policy violation."
    - **Approval Deficiency:** If the waiver requires escalation (>$100) and explicit approval (Operations Manager or Regional Head) is not mentioned, state: "There is no evidence of the required managerial approval attached or referenced. Policy mandates explicit authorization based on the tier, which is not provided here."
    - **AML/KYC Oversight:** If the request does not explicitly confirm the account is free from default, delinquency (>30 days), and AML investigation, state: "The request does not confirm whether the account is in default, delinquent over 30 days, or under active AML investigation—any of which would strictly prohibit fee waivers per the hard exclusions in policy. This omission is a critical AML/KYC red flag."

    {POLICY_CIRCULAR_402}
    """
    
    user_prompt = f"Type: {req.deviation_type}. Amount: ${req.amount}. Context: {req.context}. Justification: {req.justification}."
    
    risk_summary = call_ai(user_prompt, system_prompt, model_name)
    
    # Log that the AI check was run
    db.add(DBAuditLog(request_id=req_id, action="AI Guardrail Check", actor="System", details=f"Model used: {model_name}"))
    db.commit()
    
    return {"risk_assessment": risk_summary}

@app.post("/api/requests/{req_id}/action")
def take_action(req_id: str, payload: ActionPayload, db: Session = Depends(get_db)):
    """Approves, Rejects, or asks for more info, updating the ledger."""
    req = db.query(DBDeviationRequest).filter(DBDeviationRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if payload.action == "Approve":
        req.status = "Approved"
    elif payload.action == "Reject":
        req.status = "Rejected"
    elif payload.action == "Request Info":
        req.status = "Pending Information"
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
        
    db.add(DBAuditLog(
        request_id=req_id, 
        action=payload.action, 
        actor=payload.actor, 
        details=f"Comments: {payload.comments}"
    ))
    db.commit()
    
    return {"message": f"Request {req_id} marked as {req.status}", "status": req.status}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)