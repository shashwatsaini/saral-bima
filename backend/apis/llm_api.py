import os
import asyncio
import json
import uuid
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from ..models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
from ..functions.ai_functions import summarize_policy_async, llm_chat_response, extract_json_from_response, safe_value
from flask_jwt_extended import jwt_required
from ..rbac import role_required

llm_bp = Blueprint('llm_bp', __name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


#need to add RBAC here to diff between existing/new user & agent
@llm_bp.route("/chatbot", methods=["POST"])
@jwt_required()
@role_required(["customer", "admin", "user"])
def chatbot():
    try:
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

            print(f'[DEBUG] Total tokens used for summarization: {tokens}')
            summary_json = extract_json_from_response(summary_json['raw_output'])

            # STORE SUMMARY IN DB
            transaction = Transaction(user_id=user_id, policy_document=file_path)
            db.session.add(transaction)
            db.session.commit()

            granular_id = uuid.uuid4().int >> 96
            policy_number = summary_json.get("policy_number", str(uuid.uuid4()))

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
                )
                db.session.add(h)

            else:
                m = MotorFetchedData(
                    granular_data_field_id=granular_id,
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
                print("[DEBUG] Retrying chat with smaller model due to token limit...")
                llm_reply = asyncio.run(
                    llm_chat_response(
                        model="mistral-small-2402",
                        api_key=os.getenv("MISTRAL_API_KEY"),
                        user_query=message,
                        policy_type=fd.product,
                        summary_data=summary_context
                    )
                )

            return jsonify({
                "reply": llm_reply,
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