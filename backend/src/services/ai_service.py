from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_core.prompts import ChatPromptTemplate
from src.core.config import settings
import logging

logger = logging.getLogger(__name__)

class AIService:
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            logger.warning("GEMINI_API_KEY is not set. AI features will be disabled.")
            self.enabled = False
            return
            
        self.enabled = True
        
        # Initialize Gemini 2.5 Flash for chat
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.7
        )
        
        # Initialize Embeddings for search (used when billing is enabled)
        self.embeddings = GoogleGenerativeAIEmbeddings(
            model="models/gemini-embedding-001",
            google_api_key=settings.GEMINI_API_KEY
        )

    async def chat(self, user_message: str) -> str:
        if not self.enabled:
            return "AI Librarian sistemi su an devre disi. Lutfen yoneticiyle iletisime gecin."

        prompt = ChatPromptTemplate.from_messages([
            ("system", "Sen NexusReads dijital kutuphanesinin bas kutuphanecisisin. Kullanicilara kitap oneribilir, edebiyat konusabilirsin. Yardimsever ve kulturlu bir dil kullan."),
            ("user", "{input}")
        ])

        chain = prompt | self.llm
        
        response = await chain.ainvoke({"input": user_message})
        return response.content

ai_service = AIService()
