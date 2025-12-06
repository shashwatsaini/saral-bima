import os
import asyncio
import json
import uuid
from datetime import datetime, date
import decimal
import re
import dotenv
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from ..models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
from ..functions.ai_functions import summarize_policy_async, llm_chat_response, extract_json_from_response, translate_text
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from ..rbac import role_required


dotenv.load_dotenv()

llm_bp = Blueprint('llm_bp', __name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


#need to add RBAC here to diff between existing/new user & agent
@llm_bp.route("/chatbot", methods=["POST"])
# @jwt_required()
@role_required(["customer", "admin", "user","agent","admin"])
def chatbot():
    try:
        # print("JWT identity:", get_jwt_identity())
        # print("JWT claims:", get_jwt())

        user_id = request.form.get("user_id")
        message = request.form.get("message")     # text message from user
        policy_type = request.form.get("policy_type")  # health/motor if uploading
        policy_number = request.form.get("policy_number")

        pdf_file = request.files.get("file")  # PDF uploaded or None

        current_user = User.query.get(user_id) if user_id else None
        preferred_language = current_user.preferred_language if current_user else "en"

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
            try:
                jwt_identity = get_jwt_identity()
            except Exception:
                jwt_identity = None
            if not jwt_identity:
                return jsonify({"error": "Authentication required to upload files"}), 401

            try:
                user_row = User.query.filter_by(user_id=int(jwt_identity)).first()
            except Exception:
                user_row = None

            if not user_row:
                return jsonify({"error": "Authenticated user not found in Users table"}), 401

            transaction = Transaction(
                user_id=user_row.user_id,
                policy_document=file_path,
                transaction_date=datetime.utcnow()
            )
            db.session.add(transaction)
            db.session.commit()

            granular_id = uuid.uuid4().int >> 96
            # prefer explicit policy_number from parsed summary, otherwise generate one
            policy_number = None
            if isinstance(summary_json, dict):
                policy_number = summary_json.get("policy_number")
            if not policy_number:
                policy_number = str(uuid.uuid4())

            # If motor and vehicle reg is present, try to reuse existing motor record
            existing_motor = None
            if policy_type == "motor":
                veh_reg = (summary_json.get("veh_registration_no") or summary_json.get("veh_reg_no") or None)
                if veh_reg:
                    # normalize simple whitespace/case before lookup
                    norm_reg = str(veh_reg).strip()
                    existing_motor = MotorFetchedData.query.filter_by(veh_registration_no=norm_reg).first()
                    if existing_motor:
                        # reuse existing granular id to avoid unique constraint on veh_registration_no
                        granular_id = existing_motor.granular_data_field_id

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
                    granular_data_field_id=granular_id,
                    policy_start_date=parse_date_safe(summary_json.get("policy_start_date")),
                    policy_end_date=parse_date_safe(summary_json.get("policy_end_date")),
<<<<<<< Updated upstream
=======
                    # pincode=parse_int_safe(summary_json.get("pincode")),
>>>>>>> Stashed changes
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
                )
                db.session.add(h)

            else:
                # If we found an existing motor record earlier, update it; otherwise create new
                veh_reg_val = (summary_json.get("veh_registration_no") or summary_json.get("veh_reg_no") or None)
                if existing_motor:
                    # update fields on existing record
                    existing_motor.policy_start_date = parse_date_safe(summary_json.get("policy_start_date"))
                    existing_motor.policy_end_date = parse_date_safe(summary_json.get("policy_end_date"))
<<<<<<< Updated upstream
                    policyholder_pincode=parse_int_safe(summary_json.get("policyholder_pincode")),
=======
                    existing_motor.pincode = parse_int_safe(summary_json.get("policyholder_pincode"))
>>>>>>> Stashed changes
                    existing_motor.premiumamount = parse_decimal_safe(summary_json.get("premiumamount"))
                    existing_motor.idv = parse_decimal_safe(summary_json.get("idv"))
                    existing_motor.coverages = ensure_json_list_field(summary_json.get("coverages"))
                    existing_motor.insurer = (summary_json.get("insurer") or existing_motor.insurer)
                    existing_motor.od_premium = parse_decimal_safe(summary_json.get("od_premium"))
                    existing_motor.tp_premium = parse_decimal_safe(summary_json.get("tp_premium"))
                    existing_motor.veh_registration_no = (veh_reg_val or existing_motor.veh_registration_no)
                    existing_motor.mfg_year = parse_int_safe(summary_json.get("mfg_year")) or existing_motor.mfg_year
                    existing_motor.veh_make = (summary_json.get("veh_make") or existing_motor.veh_make)
                    existing_motor.veh_model = (summary_json.get("veh_model") or existing_motor.veh_model)
                    existing_motor.fuel = (summary_json.get("fuel") or existing_motor.fuel)
                    existing_motor.ncb = parse_decimal_safe(summary_json.get("ncb")) or existing_motor.ncb
                    existing_motor.package_type = (summary_json.get("package_type") or existing_motor.package_type)
                    db.session.add(existing_motor)
                else:
                    m = MotorFetchedData(
                        granular_data_field_id=granular_id,
                        policy_start_date=parse_date_safe(summary_json.get("policy_start_date")),
                        policy_end_date=parse_date_safe(summary_json.get("policy_end_date")),
<<<<<<< Updated upstream
                        policyholder_pincode=parse_int_safe(summary_json.get("policyholder_pincode")),
=======
                        pincode=parse_int_safe(summary_json.get("policyholder_pincode")),
>>>>>>> Stashed changes
                        premiumamount=parse_decimal_safe(summary_json.get("premiumamount")),
                        idv=parse_decimal_safe(summary_json.get("idv")),
                        coverages=ensure_json_list_field(summary_json.get("coverages")),
                        insurer=(summary_json.get("insurer") or None),
                        od_premium=parse_decimal_safe(summary_json.get("od_premium")),
                        tp_premium=parse_decimal_safe(summary_json.get("tp_premium")),
                        veh_registration_no=(veh_reg_val or None),
                        mfg_year=parse_int_safe(summary_json.get("mfg_year")),
                        veh_make=(summary_json.get("veh_make") or None),
                        veh_model=(summary_json.get("veh_model") or None),
                        fuel=(summary_json.get("fuel") or None),
                        ncb=parse_decimal_safe(summary_json.get("ncb")),
                        package_type=(summary_json.get("package_type") or None),
                    )
                    db.session.add(m)

            db.session.commit()

            # Translate if needed
            if preferred_language != "en":
                try:
                    translated_summary_text = asyncio.run(
                        translate_text(json.dumps(summary_json, indent=2), "hi")
                    )
                    summary_json_translated = translated_summary_text
                except:
                    summary_json_translated = summary_json
            else:
                summary_json_translated = summary_json

            return jsonify({
                "reply": "Your policy has been summarized successfully!",
                "summary": summary_json_translated,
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

            # convert SQLAlchemy model row to dict
            raw_summary = to_dict(p)

            # Make values JSON serializable (Decimal -> float, date/datetime -> isoformat)
            def make_json_serializable(v):
                if v is None:
                    return None
                if isinstance(v, (str, bool, int)):
                    return v
                if isinstance(v, decimal.Decimal):
                    try:
                        # prefer int when possible
                        if v == v.to_integral_value():
                            return int(v)
                    except Exception:
                        pass
                    try:
                        return float(v)
                    except Exception:
                        return str(v)
                if isinstance(v, (datetime, date)):
                    return v.isoformat()
                if isinstance(v, dict):
                    return {k: make_json_serializable(val) for k, val in v.items()}
                if isinstance(v, (list, tuple, set)):
                    return [make_json_serializable(x) for x in v]
                # fallback
                try:
                    return str(v)
                except Exception:
                    return None

            summary_context = {k: make_json_serializable(v) for k, v in raw_summary.items()}

            try:
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-medium-2505",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        user_query=message,
                        policy_type=fd.product,
                        summary_data=summary_context
                    )
                )
            except:
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        user_query=message,
                        policy_type=fd.product,
                        summary_data=summary_context
                    )
                )

            # Second LLM Call: Validation

            validation_prompt = f"""
            Your task is to validate an assistant response.

            You are given:
            1. The insurance policy data (structured JSON).
            2. The assistant's reply to the user.

            RULES:
            - The reply MUST strictly concern insurance.
            - The reply MUST be grounded ONLY in the provided policy data.
            - If the reply contains speculation, hallucination, unrelated content, or non-insurance info: RETURN ONLY this JSON exactly:
            {{"valid": false, "error": "The answer is not based on the policy or contains unrelated content."}}

            If the reply is valid and grounded:
            Return ONLY:
            {{"valid": true}}
            """

            validation_input = {
                "policy_data": summary_context,
                "assistant_reply": llm_reply
            }

            try:
                validation_result = asyncio.run(
                    llm_chat_response(
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        user_query=json.dumps(validation_input),
                        policy_type=fd.product,
                        summary_data=summary_context,
                        system_prompt=validation_prompt
                    )
                )
            except Exception:
                return jsonify({"error": "Validator failed"}), 500


            # Attempt to parse JSON
            try:
                validation_json = extract_json_from_response(validation_result)
            except Exception:
                return jsonify({"error": "Validator returned invalid format"}), 500


            if not validation_json.get("valid", False):
                return jsonify({
                    "reply": 'The answer is not based on the policy or contains unrelated content.',
                    "policy_number": policy_number
                }), 400


            if preferred_language != "en":
                try:
                    llm_reply_translated = asyncio.run(
                        translate_text(llm_reply, "hi")
                    )
                except:
                    llm_reply_translated = llm_reply
            else:
                llm_reply_translated = llm_reply

            return jsonify({
                "reply": llm_reply_translated,
                "policy_number": policy_number
            }), 200

        return jsonify({"error": "No input provided"}), 400
    except Exception as e:
        try:
            db.session.rollback()
        except Exception:
            pass
        current_app.logger.exception("Error in chatbot endpoint")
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
