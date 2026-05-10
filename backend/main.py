import asyncio
import os
import uuid
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store — fine for single-demo use
sessions: dict[str, dict] = {}

MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


class FilingFields(BaseModel):
    businessName: Optional[str] = None
    ownerName: Optional[str] = None
    businessAddress: Optional[str] = None
    managementStructure: Optional[str] = None
    registeredAgent: Optional[str] = None
    fiscalYearEnd: Optional[int] = None


class StartFilingRequest(BaseModel):
    fields: FilingFields
    language: str = "English"


@app.post("/start-filing")
async def start_filing(req: StartFilingRequest):
    session_id = str(uuid.uuid4())[:8]
    sessions[session_id] = {
        "status": "starting",
        "step": "Initializing browser agent...",
        "progress": 0.0,
        "log": [],
    }
    asyncio.create_task(run_filing_agent(session_id, req.fields))
    return {"session_id": session_id}


@app.get("/status/{session_id}")
async def get_status(session_id: str):
    if session_id not in sessions:
        return {"status": "not_found"}
    return sessions[session_id]


def update_session(session_id: str, step: str, progress: float):
    sessions[session_id]["step"] = step
    sessions[session_id]["progress"] = progress
    sessions[session_id]["log"].append(step)
    print(f"[{session_id}] {step}")


async def run_filing_agent(session_id: str, fields: FilingFields):
    from browser_use import Agent, Browser, BrowserProfile
    from browser_use.llm import ChatOpenAI

    try:
        sessions[session_id]["status"] = "running"
        update_session(session_id, "Opening browser...", 0.05)

        fiscal_month = MONTHS[fields.fiscalYearEnd - 1] if fields.fiscalYearEnd else "December"
        registered_agent = fields.registeredAgent or fields.ownerName or "Owner"

        task = f"""
You are helping a client complete an Illinois LLC formation application through the USA LLC Filing web application (a third-party filing assistant — not a government site).

Start at: https://usa-llc-filing.com/application/
1. In "Select Your State of Formation", choose Illinois.
2. Click START APPLICATION (or equivalent) and proceed through each step.

Use the following information exactly as provided:

LLC Name: {fields.businessName}
Principal Office Address: {fields.businessAddress}
Owner / Organizer Name: {fields.ownerName}
Registered Agent Name: {registered_agent}
Registered Agent Address: {fields.businessAddress}
Management Structure: {fields.managementStructure} (if member-managed, choose member-managed / managed by members; if manager-managed, choose manager-managed / managed by managers)
Fiscal Year End: {fiscal_month}

Instructions:
- Fill every required field carefully; match labels on the page even if wording differs slightly.
- If the LLC name needs to end in "LLC" and it doesn't already, add it.
- For the registered agent, use the owner's name and business address when the form asks.
- STOP at the payment/checkout page — do NOT enter any payment information or card details.
- When you reach the final review or payment screen, stop and summarize what you see.

The client is counting on you to fill this accurately.
"""

        update_session(session_id, "Launching browser agent...", 0.1)

        browser = Browser(browser_profile=BrowserProfile(headless=False))
        llm = ChatOpenAI(model="gpt-4o", api_key=os.getenv("OPENAI_API_KEY"))
        agent = Agent(task=task, llm=llm, browser=browser)

        update_session(session_id, "Opening USA LLC Filing application...", 0.15)

        result = await agent.run()

        update_session(session_id, "Reached review page — stopped before payment ✓", 1.0)
        sessions[session_id]["status"] = "complete"
        sessions[session_id]["result"] = str(result)

    except Exception as e:
        sessions[session_id]["status"] = "error"
        sessions[session_id]["step"] = f"Error: {str(e)}"
        sessions[session_id]["log"].append(f"Error: {str(e)}")
        print(f"[{session_id}] ERROR: {e}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
