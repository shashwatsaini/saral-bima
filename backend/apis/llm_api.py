import os
import asyncio
import json
import uuid
<<<<<<< HEAD
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from ..models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
from ..functions.ai_functions import summarize_policy_async, llm_chat_response, extract_json_from_response, safe_value
from flask_jwt_extended import jwt_required
=======
from datetime import datetime, date
import decimal
import re
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from ..models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
from ..functions.ai_functions import summarize_policy_async, llm_chat_response, extract_json_from_response
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
>>>>>>> 0af5586 (Integration-1 Implemented)
from ..rbac import role_required

llm_bp = Blueprint('llm_bp', __name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


#need to add RBAC here to diff between existing/new user & agent
@llm_bp.route("/chatbot", methods=["POST"])
<<<<<<< HEAD
@jwt_required()
@role_required(["customer", "admin", "user"])
def chatbot():
    try:
=======
# @jwt_required()
@role_required(["customer", "admin", "user"])
def chatbot():
    try:
        # print("JWT identity:", get_jwt_identity())
        # print("JWT claims:", get_jwt())

>>>>>>> 0af5586 (Integration-1 Implemented)
        user_id = request.form.get("user_id")
        message = request.form.get("message")     # text message from user
        policy_type = request.form.get("policy_type")  # health/motor if uploading
        policy_number = request.form.get("policy_number")

        pdf_file = request.files.get("file")  # PDF uploaded or None

        #CASE 1: PDF UPLOAD → SUMMARIZE
        if pdf_file:
            filename = secure_filename(pdf_file.filename)
            file_path = os.path.join(UPLOAD_FOLDER, filename)
            pdf_file.save(file_path)

            try:
                summary_json, tokens = asyncio.run(
                    summarize_policy_async(
                        pdf_path=file_path,
                        model="mistral-medium-2505",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        policy_type=policy_type
                    )
                )
            except:
                print("[DEBUG] Retrying with smaller model due to token limit...")
                summary_json, tokens = asyncio.run(
                    summarize_policy_async(
                        pdf_path=file_path,
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        policy_type=policy_type
                    )
                )

<<<<<<< HEAD
            print(f'[DEBUG] Total tokens used for summarization: {tokens}')
            summary_json = extract_json_from_response(summary_json['raw_output'])

            # STORE SUMMARY IN DB
            transaction = Transaction(user_id=user_id, policy_document=file_path)
=======
            # summary_json, tokens = asyncio.run(
            #     summarize_policy_async(
            #         pdf_path=file_path,
            #         model="mistral-medium-2505",
            #         api_key=os.getenv("MISTRAL_API_KEY"),
            #         policy_type=policy_type
            #     )
            # )

            # If the LLM returned unparsed text inside a wrapper (e.g. {"raw_output": "..."}),
            # try to extract a JSON object from that text so downstream code can access fields.
            if isinstance(summary_json, dict) and "raw_output" in summary_json:
                try:
                    parsed = extract_json_from_response(summary_json["raw_output"])
                    if isinstance(parsed, dict):
                        summary_json = parsed
                except Exception:
                    # keep original summary_json (may be {"raw_output": "..."})
                    current_app.logger.warning("Could not parse raw_output into JSON for file %s", filename)

            # STORE SUMMARY IN DB
            transaction = Transaction(
                user_id=user_id,
                policy_document=file_path,
                transaction_date=datetime.utcnow()
            )
>>>>>>> 0af5586 (Integration-1 Implemented)
            db.session.add(transaction)
            db.session.commit()

            granular_id = uuid.uuid4().int >> 96
<<<<<<< HEAD
            policy_number = summary_json.get("policy_number", str(uuid.uuid4()))
=======
            # prefer explicit policy_number from parsed summary, otherwise generate one
            policy_number = None
            if isinstance(summary_json, dict):
                policy_number = summary_json.get("policy_number")
            if not policy_number:
                policy_number = str(uuid.uuid4())
>>>>>>> 0af5586 (Integration-1 Implemented)

            fd = FetchedDetails(
                policy_number = policy_number,
                transaction_id = transaction.transaction_id,
                product = policy_type,
                granular_data_field_id = granular_id
            )
            db.session.add(fd)

            # Save extracted fields
            if policy_type == "health":
                h = HealthFetchedData(
<<<<<<< HEAD
                   granular_data_field_id=granular_id,
                    policy_start_date=safe_value(summary_json.get("policy_start_date"), "date"),
                    policy_end_date=safe_value(summary_json.get("policy_end_date"), "date"),
                    premiumamount=safe_value(summary_json.get("premiumamount"), "float"),
                    suminsured=safe_value(summary_json.get("suminsured"), "float"),
                    coverages=safe_value(summary_json.get("coverages"), "json"),
                    waiting_period=safe_value(summary_json.get("waiting_period"), "json"),
                    policyholder_name=safe_value(summary_json.get("policy_holder_name"), "str"),
                    policyholder_age=safe_value(summary_json.get("policy_holder_age"), "int"),
                    policyholder_gender=safe_value(summary_json.get("policy_holder_gender"), "str"),
                    plan_type=safe_value(summary_json.get("plan_type"), "str"),
                    policy_tenure=safe_value(summary_json.get("policy_tenure"), "int"),
                    insurer=safe_value(summary_json.get("insurer"), "str"),
                    inclusion=safe_value(summary_json.get("inclusions"), "json"),
                    exclusion=safe_value(summary_json.get("exclusions"), "json"),
                    health_freebie=safe_value(summary_json.get("health_freebie"), "json")
=======
                    granular_data_field_id=granular_id,
                    policy_start_date=parse_date_safe(summary_json.get("policy_start_date")),
                    policy_end_date=parse_date_safe(summary_json.get("policy_end_date")),
                    premiumamount=parse_decimal_safe(summary_json.get("premiumamount")),
                    suminsured=parse_decimal_safe(summary_json.get("suminsured")),
                    coverages=ensure_json_list_field(summary_json.get("coverages")),
                    waiting_period=(summary_json.get("waiting_period") or None),
                    policyholder_name=(summary_json.get("policy_holder_name") or None),
                    policyholder_age=parse_int_safe(summary_json.get("policy_holder_age")),
                    policyholder_gender=(summary_json.get("policy_holder_gender") or None),
                    policyholder_address=(summary_json.get("policyholder_address") or None),
                    policyholder_pincode=(summary_json.get("policyholder_pincode") or None),
                    plan_type=(summary_json.get("plan_type") or None),
                    policy_tenure=parse_int_safe(summary_json.get("policy_tenure")),
                    insurer=(summary_json.get("insurer") or None),
                    inclusion=ensure_json_list_field(summary_json.get("inclusions") or summary_json.get("inclusion")),
                    exclusion=ensure_json_list_field(summary_json.get("exclusions") or summary_json.get("exclusion")),
                    health_freebie=ensure_json_list_field(summary_json.get("health_freebie"))
>>>>>>> 0af5586 (Integration-1 Implemented)
                )
                db.session.add(h)

            else:
                m = MotorFetchedData(
                    granular_data_field_id=granular_id,
<<<<<<< HEAD
                    policy_start_date=safe_value(summary_json.get("policy_start_date"), "date"),
                    policy_end_date=safe_value(summary_json.get("policy_end_date"), "date"),
                    premiumamount=safe_value(summary_json.get("premiumamount"), "numeric"),
                    idv=safe_value(summary_json.get("idv"), "numeric"),
                    coverages=safe_value(summary_json.get("coverages"), "json"),
                    insurer=safe_value(summary_json.get("insurer"), "str"),
                    od_premium=safe_value(summary_json.get("od_premium"), "numeric"),
                    tp_premium=safe_value(summary_json.get("tp_premium"), "numeric"),
                    veh_registration_no=safe_value(summary_json.get("veh_registration_no"), "str"),
                    mfg_year=safe_value(summary_json.get("mfg_year"), "int"),
                    veh_make=safe_value(summary_json.get("veh_make"), "str"),
                    veh_model=safe_value(summary_json.get("veh_model"), "str"),
                    fuel=safe_value(summary_json.get("fuel"), "str"),
                    ncb=safe_value(summary_json.get("ncb"), "numeric"),
                    package_type=safe_value(summary_json.get("package_type"), "str"),
                    policy_holder_name=safe_value(summary_json.get("policy_holder_name"), "str"),
                    policyholder_address=safe_value(summary_json.get("policyholder_address"), "str"),
                    policyholder_pincode=safe_value(summary_json.get("policyholder_pincode"), "str"),
=======
                    policy_start_date=parse_date_safe(summary_json.get("policy_start_date")),
                    policy_end_date=parse_date_safe(summary_json.get("policy_end_date")),
                    premiumamount=parse_decimal_safe(summary_json.get("premiumamount")),
                    idv=parse_decimal_safe(summary_json.get("idv")),
                    coverages=ensure_json_list_field(summary_json.get("coverages")),
                    insurer=(summary_json.get("insurer") or None),
                    od_premium=parse_decimal_safe(summary_json.get("od_premium")),
                    tp_premium=parse_decimal_safe(summary_json.get("tp_premium")),
                    veh_registration_no=(summary_json.get("veh_registration_no") or None),
                    mfg_year=parse_int_safe(summary_json.get("mfg_year")),
                    veh_make=(summary_json.get("veh_make") or None),
                    veh_model=(summary_json.get("veh_model") or None),
                    fuel=(summary_json.get("fuel") or None),
                    ncb=parse_decimal_safe(summary_json.get("ncb")),
                    package_type=(summary_json.get("package_type") or None),
>>>>>>> 0af5586 (Integration-1 Implemented)
                )
                db.session.add(m)

            db.session.commit()

            return jsonify({
                "reply": "Your policy has been summarized successfully!",
                "summary": summary_json,
                "policy_number": policy_number
            }), 200

        #CASE 2: USER TEXT MESSAGE → CHAT ABOUT POLICY
        if message:

            fd = FetchedDetails.query.filter_by(policy_number=policy_number).first()
            if not fd:
                return jsonify({"error": "Policy not found"}), 404

            if fd.product == "health":
                p = HealthFetchedData.query.get(fd.granular_data_field_id)
            else:
                p = MotorFetchedData.query.get(fd.granular_data_field_id)

            def to_dict(obj):
                return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}

            summary_context = to_dict(p)

<<<<<<< HEAD
=======
            # llm_reply = asyncio.run(
            #     llm_chat_response(
            #         model="mistral-medium-2505",
            #         api_key=os.getenv("MISTRAL_API_KEY1"),
            #         user_query=message,
            #         policy_type=fd.product,
            #         summary_data=summary_context
            #     )
            # )


>>>>>>> 0af5586 (Integration-1 Implemented)
            try:
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-medium-2505",
<<<<<<< HEAD
                        api_key=os.getenv("MISTRAL_API_KEY"),
=======
                        api_key=os.getenv("MISTRAL_API_KEY1"),
>>>>>>> 0af5586 (Integration-1 Implemented)
                        user_query=message,
                        policy_type=fd.product,
                        summary_data=summary_context
                    )
                )
            except:
<<<<<<< HEAD
                print("[DEBUG] Retrying chat with smaller model due to token limit...")
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY"),
=======
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY1"),
>>>>>>> 0af5586 (Integration-1 Implemented)
                        user_query=message,
                        policy_type=fd.product,
                        summary_data=summary_context
                    )
                )

            return jsonify({
                "reply": llm_reply,
                "policy_number": policy_number
<<<<<<< HEAD
            }), 200
=======
            # }), 200
            }, 200)
>>>>>>> 0af5586 (Integration-1 Implemented)

        return jsonify({"error": "No input provided"}), 400
    except Exception as e:
        try:
            db.session.rollback()
        except Exception:
            pass
        current_app.logger.exception("Error in chatbot endpoint")
<<<<<<< HEAD
        return jsonify({"error": "Server error", "details": str(e)}), 500
=======
        return jsonify({"error": "Server error", "details": str(e)}), 500

# -------------------------
# Helpers: safe conversions
# -------------------------
def parse_date_safe(v):
    """
    Accepts a value v that may be a date string (ISO or common formats) or other.
    Returns a datetime.date or None when not parseable or when value indicates 'Not specified'.
    """
    if v is None:
        return None
    if isinstance(v, date):
        return v
    s = str(v).strip()
    if not s or s.lower() in ("not specified", "not specified.", "n/a", "na", "unknown", "none", "-"):
        return None
    # Try ISO first
    try:
        return datetime.fromisoformat(s).date()
    except Exception:
        pass
    # Try common formats (dd MM yyyy, dd MMM yyyy, etc.)
    fmts = ["%d-%m-%Y", "%d/%m/%Y", "%d %b %Y", "%d %B %Y", "%Y-%m-%d"]
    for f in fmts:
        try:
            return datetime.strptime(s, f).date()
        except Exception:
            continue
    # Try to extract a YYYY or YYYY-MM or YYYY-MM-DD pattern
    m = re.search(r"(\d{4}(?:[-/]\d{2}(?:[-/]\d{2})?)?)", s)
    if m:
        try:
            return datetime.fromisoformat(m.group(1)).date()
        except Exception:
            pass
    return None

def parse_decimal_safe(v):
    """
    Convert v to Decimal or None. If v is a string with currency symbols, extract numeric part.
    """
    if v is None:
        return None
    if isinstance(v, (int, float, decimal.Decimal)):
        try:
            return decimal.Decimal(str(v))
        except Exception:
            return None
    s = str(v).strip()
    if not s or s.lower() in ("not specified", "n/a", "na", "none", "-"):
        return None
    # remove currency symbols and commas
    s_clean = re.sub(r"[^\d.\-]", "", s)
    if not s_clean:
        return None
    try:
        return decimal.Decimal(s_clean)
    except Exception:
        # try to extract first number
        m = re.search(r"[-+]?\d*\.?\d+", s_clean)
        if m:
            try:
                return decimal.Decimal(m.group(0))
            except Exception:
                return None
    return None

def parse_int_safe(v):
    if v is None:
        return None
    if isinstance(v, int):
        return v
    s = str(v).strip()
    if not s or s.lower() in ("not specified", "n/a", "na", "none", "-"):
        return None
    m = re.search(r"-?\d+", s)
    if m:
        try:
            return int(m.group(0))
        except Exception:
            return None
    return None

def ensure_json_list_field(v):
    """Return JSON string for list/iterable, or None for empty/unparseable."""
    if v is None:
        return None
    if isinstance(v, (list, tuple)):
        try:
            return json.dumps(v)
        except Exception:
            return None
    # if string, try to parse it if looks like JSON array, else split by commas
    s = str(v).strip()
    if not s:
        return None
    try:
        parsed = json.loads(s)
        if isinstance(parsed, (list, tuple)):
            return json.dumps(parsed)
    except Exception:
        # fallback: split by comma if it looks like comma-separated
        if "," in s:
            parts = [p.strip() for p in s.split(",") if p.strip()]
            if parts:
                return json.dumps(parts)
    return json.dumps([s])  # wrap single value
>>>>>>> 0af5586 (Integration-1 Implemented)
