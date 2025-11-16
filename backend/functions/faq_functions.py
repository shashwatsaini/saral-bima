from mistralai import Mistral
import json

async def generate_faqs_from_escalations(model, api_key, escalation_texts):
    """
    Generates FAQs from escalation text logs.
    escalation_texts: list of escalation strings
    returns: list of dicts [{ "question": "...", "answer": "..." }]
    """

    SYSTEM_PROMPT = """
    You are an insurance domain expert.
    Your task is to read escalation logs and convert them into clear, simple FAQs.
    
    Rules:
    - Identify the most common issues, confusions, or repeated themes in the escalation texts.
    - Generate FAQs in the format: {"question": "...", "answer": "..."}
    - Answers must be short, simple, and actionable.
    - Do NOT invent new information — use only what is explicitly or implicitly present in the escalation logs.
    - If something is unclear, generalize safely; do not assume policy data.
    """

    USER_PROMPT = f"""
    Here are the escalation logs:

    {json.dumps(escalation_texts, indent=2)}

    Convert these into a clean list of FAQs.
    Each FAQ should reflect a common problem users faced.
    """

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": USER_PROMPT}
    ]

    async with Mistral(api_key=api_key) as client:
        completion = await client.chat.complete_async(
            model=model,
            messages=messages,
            temperature=0.2
        )

    return completion.choices[0].message.content.strip()
