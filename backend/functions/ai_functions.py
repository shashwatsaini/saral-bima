import os
import httpx
import uuid
import json
import regex as re
import asyncio
from PyPDF2 import PdfReader
from mistralai import Mistral

def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract text from all pages in a PDF."""
    reader = PdfReader(pdf_path)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def chunk_text(text: str, max_chars: int = 4000) -> list[str]:
    """Split long text into overlapping chunks."""
    return [text[i:i + max_chars] for i in range(0, len(text), max_chars)]


async def summarize_chunk_async(mistral: Mistral, model: str, chunk: str, policy_type: str) -> tuple[str, int]:
    """Asynchronously summarize one chunk of text with Mistral."""

    if policy_type.lower() == "health":
        focus_text = """
        Summarize this Health Insurance policy section.
        Extract or summarize: sum insured, coverages/inclusions, exclusions, waiting periods,
        freebies/benefits, and policy tenure.
        """
    elif policy_type.lower() == "motor":
        focus_text = """
        Summarize this Motor Insurance policy section.
        Extract or summarize: IDV, premium amounts (OD and TP), policy start/end dates,
        vehicle details (make, model, registration, manufacturing year, fuel),
        and coverages or add-ons.
        """
    else:
        raise ValueError("policy_type must be either 'health' or 'motor'.")

    prompt = f"""{focus_text}

    Text:
    {chunk}
    """

    res = await mistral.chat.complete_async(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        stream=False
    )

    return res.choices[0].message.content.strip(), res.usage.total_tokens


async def combine_summaries_async(mistral: Mistral, model: str, summaries: list[str], policy_type: str) -> tuple[dict, int]:
    """Combine multiple summaries into one structured JSON based on policy type."""

    if policy_type.lower() == "health":
        schema = {
            "policy_type": "health",
            "policy_holder_name": "...",
            "policy_holder_age": "...",
            "policy_holder_gender": "...",
            "policyholder_pincode": "...",
            "suminsured": "...",
            "coverages": ["..."],
            "exclusions": ["..."],
            "waiting_period": "...",
            "policy_start_date": "...",
            "policy_end_date": "...",
            "inclusions": ["..."],
            "health_freebie": ["..."],
            "insurer": "...",
            "summary": "..."
        }
    else:
        schema = {
            "policy_type": "motor",
            "policy_start_date": "...",
            "policy_end_date": "...",
            "policyholder_pincode": "...",
            "premiumamount": "...",
            "idv": "...",
            "coverages": ["..."],
            "insurer": "...",
            "od_premium": "...",
            "tp_premium": "...",
            "veh_registration_no": "...",
            "mfg_year": "...",
            "veh_make": "...",
            "veh_model": "...",
            "fuel": "...",
            "ncb": "...",
            "package_type": "...",
            "summary": "..."
        }

    combined_prompt = f"""
        You are an expert insurance document parser.

        Combine the partial summaries below into a SINGLE structured JSON for a {policy_type} policy.

        IMPORTANT FORMAT RULES — FOLLOW STRICTLY:
        1. The JSON MUST MATCH THE PROVIDED SCHEMA EXACTLY.
        2. DO NOT create nested objects.
        3. DO NOT create nested dictionaries inside fields.
        4. Arrays must contain ONLY plain strings (not objects).
        5. Each field value must be:
        - a simple string, OR
        - a number (if appropriate), OR
        - a flat list of strings.
        6. If you don't know a value, return an empty string "".
        7. For items like waiting_period, suminsured, premiumamount, idv:
        → Return them as simple strings only.
        8. NEVER return dictionaries like {{"x": "..."}} — convert them into flat strings instead.

        Here are the partial summaries:
        {summaries}

        Return ONLY valid JSON. Do NOT include explanations, markdown, or code fences.

        THE REQUIRED SCHEMA:
        {json.dumps(schema, indent=2)}
        """

    res = await mistral.chat.complete_async(
        model=model,
        messages=[{"role": "user", "content": combined_prompt}],
        stream=False
    )

    content = res.choices[0].message.content.strip()
    try:
        parsed = json.loads(content)
    except Exception:
        parsed = {"raw_output": content}

    return parsed, res.usage.total_tokens


async def summarize_policy_async(pdf_path: str, model: str, api_key: str, policy_type: str) -> dict:
    """Full async summarization pipeline for long insurance PDFs."""

    async with Mistral(api_key=api_key) as mistral:

        # Step 1: Extract text and chunk
        text = extract_text_from_pdf(pdf_path)
        chunks = chunk_text(text)

        print(f"🔹 Summarizing {len(chunks)} chunks concurrently for {policy_type} policy...")

        # Step 2: Run async summarization for all chunks
        tasks = [summarize_chunk_async(mistral, model, c, policy_type) for c in chunks]

        partial_summaries = []
        total_tokens = 0

        for task in asyncio.as_completed(tasks):
            summary, tokens = await task
            partial_summaries.append(summary)
            total_tokens += tokens

        # Step 3: Combine summaries into structured JSON
        print("🔹 Combining summaries into structured JSON...")
        final_summary, combine_tokens = await combine_summaries_async(mistral, model, partial_summaries, policy_type)

        total_tokens += combine_tokens

    return final_summary, total_tokens


def extract_json_from_response(response_text: str):
    """Extract JSON inside ```json``` fences or inside the first {...} block.""" 
    match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", response_text)
    if match:
        json_str = match.group(1)
    else:
        match = re.search(r"(\{[\s\S]*\})", response_text)
        if not match:
            raise ValueError("No JSON object found in response.")
        json_str = match.group(1)

    try:
        return json.loads(json_str)
    except json.JSONDecodeError:
        json_str = json_str.replace("\n", " ").replace("\r", " ")
        json_str = re.sub(r",\s*}", "}", json_str)
        json_str = re.sub(r",\s*]", "]", json_str)
        return json.loads(json_str)

# def safe_value(val, expected_type):
#     """
#     Convert val to expected_type if possible.
#     Return None if conversion fails or val is invalid for the type.
#     """
#     from datetime import datetime
#     import json

#     if val is None:
#         return None

#     if expected_type == "date":
#         try:
#             return datetime.strptime(val, "%Y-%m-%d").date()
#         except Exception:
#             return None

#     if expected_type == "float" or expected_type == "numeric":
#         try:
#             return float(val)
#         except Exception:
#             return None

#     if expected_type == "int":
#         try:
#             return int(val)
#         except Exception:
#             return None

#     if expected_type == "json":
#         try:
#             return json.dumps(val)
#         except Exception:
#             return None

#     # For string/text fields
#     return str(val)

async def llm_chat_response(model, api_key, user_query, policy_type, summary_data, system_prompt=None):
    """
    Creates a structured message for the LLM.
    Sends user's question + policy extracted fields + policy type.
    """

    if system_prompt is None:
        SYSTEM_PROMPT = """
            You are an insurance expert chatbot.
            Use ONLY the extracted policy fields provided.
            If the user asks about something not included, tell them it's not available.
            Always answer in simple language.
        """
    else:
        SYSTEM_PROMPT = system_prompt

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        },
        {
            "role": "user",
            "content": (
                f"User Query: {user_query}\n"
                f"Policy Type: {policy_type}\n"
                f"Extracted Policy Fields (JSON):\n{json.dumps(summary_data, indent=2)}"
            )
        }
    ]

    async with Mistral(api_key=api_key) as client:
        completion = await client.chat.complete_async(
            model=model,
            messages=messages,
            temperature=0.2
        )

    return completion.choices[0].message.content.strip()

async def translate_text(text, target_lang):
    """
    Translate entire JSON-compatible object while preserving structure.
    Only string values will be translated using Azure Translator.
    """

    if target_lang == "en":
        return text  # no translation needed

    key = os.getenv("AZURE_TRANSLATOR_KEY")
    region = os.getenv("AZURE_TRANSLATOR_REGION")
    endpoint = os.getenv("AZURE_TRANSLATOR_ENDPOINT", "https://api.cognitive.microsofttranslator.com")

    async def translate_string(s):
        url = f"{endpoint}/translate?api-version=3.0&to={target_lang}"
        headers = {
            "Ocp-Apim-Subscription-Key": key,
            "Ocp-Apim-Subscription-Region": region,
            "Content-Type": "application/json",
            "X-ClientTraceId": str(uuid.uuid4())
        }
        body = [{"text": s}]
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(url, headers=headers, json=body)
            resp.raise_for_status()
            data = resp.json()
        return data[0]["translations"][0]["text"]

    # --- Recursive walk ---
    async def walk(obj):
        if isinstance(obj, str):
            return await translate_string(obj)
        if isinstance(obj, list):
            return [await walk(item) for item in obj]
        if isinstance(obj, dict):
            return {k: await walk(v) for k, v in obj.items()}
        return obj  # numbers, bools, None stay same

    if isinstance(text, str):
        try:
            parsed = json.loads(text)
        except Exception:
            return await translate_string(text)
    else:
        parsed = text

    return await walk(parsed)

