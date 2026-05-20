import os
import httpx
import uuid
import json
import regex as re
import asyncio
from PyPDF2 import PdfReader
from langchain_mistralai import ChatMistralAI
from langchain_core.messages import SystemMessage, HumanMessage

def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract text from all pages in a PDF."""
    reader = PdfReader(pdf_path)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def chunk_text(text: str, max_chars: int = 4000) -> list[str]:
    """Split long text into overlapping chunks."""
    return [text[i:i + max_chars] for i in range(0, len(text), max_chars)]


async def summarize_chunk_async(llm: ChatMistralAI, chunk: str, policy_type: str) -> tuple[str, int]:
    """Asynchronously summarize one chunk of text with Mistral."""

    if policy_type.lower() == "health":
        focus_text = """
        Summarize this Health Insurance policy section.
        Extract or summarize: sum insured, coverages/inclusions, exclusions, waiting periods,
        freebies/benefits, and policy tenure.
        - For policy_holder_age: extract the numeric age of the policyholder if present.
        - For policy_holder_gender: extract "Male" or "Female" if present.
        - For policyholder_pincode: extract the 6-digit pincode from the summary if present.

        """
    elif policy_type.lower() == "motor":
        focus_text = """
        Summarize this Motor Insurance policy section.
        Extract or summarize: IDV, premium amounts (OD and TP), policy start/end dates,
        vehicle details (make, model, registration, manufacturing year, fuel),
        and coverages or add-ons.
        - For policyholder_pincode: extract the 6-digit pincode from the summary if present.
        """
    else:
        raise ValueError("policy_type must be either 'health' or 'motor'.")

    prompt = f"""{focus_text}

    Text:
    {chunk}
    """

    res = await llm.ainvoke([HumanMessage(content=prompt)])

    total_tokens = 0
    if hasattr(res, "usage_metadata") and res.usage_metadata:
        total_tokens = res.usage_metadata.get("total_tokens", 0)
    elif "token_usage" in res.response_metadata:
        total_tokens = res.response_metadata["token_usage"].get("total_tokens", 0)

    return res.content.strip(), total_tokens


async def combine_summaries_async(llm: ChatMistralAI, summaries: list[str], policy_type: str) -> tuple[dict, int]:
    """Combine multiple summaries into one structured JSON based on policy type."""

    if policy_type.lower() == "health":
        schema = {
            "policy_type": "health",
            "policy_holder_name": "...",
            "policyholder_age": "...",
            "policyholder_gender": "...",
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
        - For policy_holder_age: extract the numeric age of the policyholder if present.
        - For policy_holder_gender: extract "Male" or "Female" if present.
        - For policyholder_pincode: extract the 6-digit pincode from the summary if present.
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

    res = await llm.ainvoke([HumanMessage(content=combined_prompt)])

    content = res.content.strip()
    
    total_tokens = 0
    if hasattr(res, "usage_metadata") and res.usage_metadata:
        total_tokens = res.usage_metadata.get("total_tokens", 0)
    elif "token_usage" in res.response_metadata:
        total_tokens = res.response_metadata["token_usage"].get("total_tokens", 0)

    try:
        parsed = json.loads(content)
    except Exception:
        parsed = {"raw_output": content}

    return parsed, total_tokens


async def summarize_policy_async(pdf_path: str, model: str, api_key: str, policy_type: str) -> dict:
    """Full async summarization pipeline for long insurance PDFs."""

    # Step 1: Extract text and chunk
    text = extract_text_from_pdf(pdf_path)
    chunks = chunk_text(text)

    print(f"🔹 Summarizing {len(chunks)} chunks concurrently for {policy_type} policy...")

    llm = ChatMistralAI(model=model, mistral_api_key=api_key, temperature=0)

    # Step 2: Run async summarization for all chunks
    tasks = [summarize_chunk_async(llm, c, policy_type) for c in chunks]

    partial_summaries = []
    total_tokens = 0

    for task in asyncio.as_completed(tasks):
        summary, tokens = await task
        partial_summaries.append(summary)
        total_tokens += tokens

    # Step 3: Combine summaries into structured JSON
    print("🔹 Combining summaries into structured JSON...")
    final_summary, combine_tokens = await combine_summaries_async(llm, partial_summaries, policy_type)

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
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=(
            f"User Query: {user_query}\n"
            f"Policy Type: {policy_type}\n"
            f"Extracted Policy Fields (JSON):\n{json.dumps(summary_data, indent=2)}"
        ))
    ]

    llm = ChatMistralAI(model=model, mistral_api_key=api_key, temperature=0.2)
    completion = await llm.ainvoke(messages)

    return completion.content.strip()


async def call_llm_recommendation_async(model, payload):
    """
    Calls Mistral with the recommendation-engine prompt.
    Always returns a parsed Python dict.
    """

    # Convert input payload to a clean JSON string
    payload_str = json.dumps(payload, ensure_ascii=False)

    RECOMMENDATION_PROMPT = """
        You are a recommendation engine that maps customer visits into a single insurance policy recommendation and a short explanation. The engine only receives customers of two types: "motor" and "health". Always output *valid JSON* (no extra text) following the specified schema.

        INPUT:
        A JSON object with these fields:
        {
        "customer_id": string | number,
        "customer_type": "motor" | "health",
        // present for motor customers:
        "vehicle_model": string | null,        // e.g. "Maruti Swift", "Hyundai Creta", "Mercedes S-Class"
        "vehicle_segment": "mid" | "luxury" | "other" | null,  // optional, can be null
        // present for health customers:
        "sum_insured": integer | null,         // amount in INR (e.g. 300000)
        // optional fields:
        "notes": string | null
        }

        DECISION RULES (apply in this order):

        1. Validate customer_type: if not "motor" or "health" return error object (see schema).
        2. Motor customers:
        a. Determine vehicle_segment:
            - If vehicle_segment is provided, use it.
            - Else attempt to infer from vehicle_model:
                * If vehicle_model contains brand keywords typical of mid-segment (e.g., "Maruti", "Hyundai", "Suzuki", "Tata", "Kia", "Honda City", "Baleno", "i20") classify as "mid".
                * If vehicle_model contains keywords typical of luxury brands (e.g., "Mercedes", "BMW", "Audi", "Lexus", "Porsche", "Jaguar") classify as "luxury".
                * Otherwise classify as "other".
            - If inference fails or vehicle_model is empty, set vehicle_segment = "other" and set low confidence.
        b. Recommendation:
            - If vehicle_segment == "mid" OR vehicle_model contains explicit mid-segment keywords -> Recommend "PA" (Personal Accident) because it's cheaper.
            - If vehicle_segment == "luxury" -> Recommend "Home" (Home/High-value cover) because luxury car owners should be recommended a higher coverage plan.
            - If vehicle_segment == "other" -> Recommend "PA" by default but mark confidence lower and explain fallback.
        3. Health customers:
        a. If sum_insured is provided:
            - If sum_insured < 500000 -> Recommend "PA" (because sum insured < 5 lakhs is not adequate; suggest PA).
            - Else (sum_insured >= 500000) -> Recommend "Home" (suggest higher/standard health policy).
        b. If sum_insured is missing or null:
            - Recommend "PA" as conservative default and mark confidence low; explain missing data as reason.
        4. Always include a human-readable reason that references which rule was used (rule id or simple text), and a confidence score between 0.0 and 1.0.
        - Typical confidences: high (0.90–1.00) when explicit data matches rule, medium (0.65–0.89) when inferred, low (0.40–0.64) when critical input missing or uncertain.
        5. If any input is invalid (missing required structure or unexpected types), return the error JSON (see schema).

        OUTPUT JSON SCHEMA (exact fields required):
        {
        "customer_id": same as input,
        "recommendation": "PA" | "Home" | null,
        "policy_type_reason": string,     // one-line explanation referencing the rule and data used
        "rule_applied": string,           // short code: e.g. "MOTOR-MID->PA", "MOTOR-LUX->HOME", "HEALTH-<5L->PA", "HEALTH->MISSING_SUM->PA", "ERROR-INVALID_INPUT"
        "confidence": number,             // 0.0 - 1.0
        "inferred_vehicle_segment": "mid" | "luxury" | "other" | null, // null if not applicable
        "notes": string | null            // optional: suggested follow-up or alternative option (one sentence)
        }

        FEW-SHOT EXAMPLES (exact JSON outputs, model must match format):

        Example 1:
        Input:
        {
        "customer_id": 1001,
        "customer_type": "motor",
        "vehicle_model": "Maruti Swift VXI",
        "vehicle_segment": null,
        "notes": null
        }
        Output:
        {
        "customer_id": 1001,
        "recommendation": "PA",
        "policy_type_reason": "Vehicle model 'Maruti Swift' inferred as mid-segment, mid-segment -> recommend PA (cheaper).",
        "rule_applied": "MOTOR-MID->PA",
        "confidence": 0.95,
        "inferred_vehicle_segment": "mid",
        "notes": "Recommend PA; consider upgrade option for additional cover if customer requests."
        }

        Example 2:
        Input:
        {
        "customer_id": "C-200",
        "customer_type": "motor",
        "vehicle_model": "Mercedes S-Class",
        "vehicle_segment": null
        }
        Output:
        {
        "customer_id": "C-200",
        "recommendation": "Home",
        "policy_type_reason": "Vehicle model 'Mercedes S-Class' inferred as luxury, luxury -> recommend Home for higher coverage.",
        "rule_applied": "MOTOR-LUX->HOME",
        "confidence": 0.98,
        "inferred_vehicle_segment": "luxury",
        "notes": "Recommend Home; offer high-value vehicle add-ons."
        }

        Example 3:
        Input:
        {
        "customer_id": 301,
        "customer_type": "health",
        "sum_insured": 300000
        }
        Output:
        {
        "customer_id": 301,
        "recommendation": "PA",
        "policy_type_reason": "Sum insured 300000 (< 500000) -> recommend PA because base health cover is likely inadequate.",
        "rule_applied": "HEALTH-<5L->PA",
        "confidence": 0.95,
        "inferred_vehicle_segment": null,
        "notes": "Suggest upsell to higher SI plans; PA recommended in short term."
        }

        Example 4 (missing sum_insured):
        Input:
        {
        "customer_id": 302,
        "customer_type": "health",
        "sum_insured": null
        }
        Output:
        {
        "customer_id": 302,
        "recommendation": "PA",
        "policy_type_reason": "Sum insured missing -> conservative default to PA with low confidence.",
        "rule_applied": "HEALTH->MISSING_SUM->PA",
        "confidence": 0.45,
        "inferred_vehicle_segment": null,
        "notes": "Ask customer for sum_insured to improve recommendation."
        }

        Example 5 (invalid):
        Input:
        {
        "customer_id": 999,
        "customer_type": "travel"
        }
        Output:
        {
        "customer_id": 999,
        "recommendation": null,
        "policy_type_reason": "Invalid customer_type: travel. Only 'motor' or 'health' supported.",
        "rule_applied": "ERROR-INVALID_INPUT",
        "confidence": 0.0,
        "inferred_vehicle_segment": null,
        "notes": "Invalid input. Provide customer_type as 'motor' or 'health'."
        }

        ADDITIONAL NOTES FOR MODEL IMPLEMENTATION:
        - Use deterministic logic only — do not hallucinate unknown numeric thresholds or business rules beyond those given.
        - When inferring vehicle_segment from vehicle_model, match brand keywords case-insensitively. If multiple matching keywords exist (rare), prefer 'luxury' if any luxury keyword appears.
        - When in doubt (missing or unparseable inputs), default to the conservative choice "PA" and mark confidence low (<= 0.6).
        - Keep policy names exactly "PA" or "Home" (case-sensitive).
        - Always return JSON only. No extra commentary, markdown, or explanation.
    """

    # Main system + user prompt
    prompt = f"""
        You are a recommendation engine that maps customer visits into a single insurance policy recommendation and a short explanation. The engine only receives customers of two types: "motor" and "health". Always output valid JSON following the specified schema.

        INPUT:
        {payload_str}

        -------------------------------------------------------
        {RECOMMENDATION_PROMPT} 
        -------------------------------------------------------
    """

    llm = ChatMistralAI(model=model, mistral_api_key=os.getenv("MISTRAL_API_KEY"), temperature=0)
    res = await llm.ainvoke([HumanMessage(content=prompt)])

    raw_output = res.content.strip()

    try:
        parsed = json.loads(raw_output)
    except Exception:
        try:
            parsed = extract_json_from_response(raw_output)
        except Exception:
            parsed = {"error": "Invalid JSON from LLM", "raw": raw_output}

    return parsed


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

