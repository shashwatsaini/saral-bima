import os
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
    Combine and refine the following partial summaries into a single structured JSON
    for a {policy_type} insurance policy.

    Partial summaries:
    {summaries}

    Return your answer strictly as JSON matching this schema:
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
<<<<<<< HEAD
    
=======
>>>>>>> 0af5586 (Integration-1 Implemented)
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

<<<<<<< HEAD
def safe_value(val, expected_type):
    """
    Convert val to expected_type if possible.
    Return None if conversion fails or val is invalid for the type.
    """
    from datetime import datetime
    import json

    if val is None:
        return None

    if expected_type == "date":
        try:
            return datetime.strptime(val, "%Y-%m-%d").date()
        except Exception:
            return None

    if expected_type == "float" or expected_type == "numeric":
        try:
            return float(val)
        except Exception:
            return None

    if expected_type == "int":
        try:
            return int(val)
        except Exception:
            return None

    if expected_type == "json":
        try:
            return json.dumps(val)
        except Exception:
            return None

    # For string/text fields
    return str(val)

=======
>>>>>>> 0af5586 (Integration-1 Implemented)
async def llm_chat_response(model, api_key, user_query, policy_type, summary_data):
    """
    Creates a structured message for the LLM.
    Sends user's question + policy extracted fields + policy type.
    """

    SYSTEM_PROMPT = """
        You are an insurance expert chatbot.
        Use ONLY the extracted policy fields provided.
        If the user asks about something not included, tell them it's not available.
        Always answer in simple language.
    """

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