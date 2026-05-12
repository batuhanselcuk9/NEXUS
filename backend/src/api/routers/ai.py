from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from src.services.ai_service import ai_service

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

@router.post("/chat", response_model=ChatResponse)
async def chat_with_librarian(request: ChatRequest):
    try:
        reply = await ai_service.chat(request.message)
        return ChatResponse(response=reply)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
