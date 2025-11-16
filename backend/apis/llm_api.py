import os
import asyncio
import json
import uuid
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData
from functions.ai_functions import summarize_policy_async

llm_bp = Blueprint('llm_bp', __name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

async def llm_chat_response(model, api_key, user_query, policy_type, summary_data):
    """
    Creates a structured message for the LLM.
    Sends user's question + policy extracted fields + policy type.
    """
    from mistralai import Mistral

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

#need to add RBAC here to diff between existing/new user & agent
@llm_bp.route("/chatbot", methods=["POST"])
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

            summary_json, tokens = asyncio.run(
                summarize_policy_async(
                    pdf_path=file_path,
                    model="mistral-medium-2505",
                    api_key=os.getenv("MISTRAL_API_KEY"),
                    policy_type=policy_type
                )
            )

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
                    policy_start_date=summary_json.get("policy_start_date"),
                    policy_end_date=summary_json.get("policy_end_date"),
                    premiumamount=summary_json.get("premiumamount"),
                    suminsured=summary_json.get("suminsured"),
                    coverages=json.dumps(summary_json.get("coverages")),
                    waiting_period=summary_json.get("waiting_period"),
                    policyholder_name=summary_json.get("policy_holder_name"),
                    policyholder_age=summary_json.get("policy_holder_age"),
                    policyholder_gender=summary_json.get("policy_holder_gender"),
                    plan_type=summary_json.get("plan_type"),
                    policy_tenure=summary_json.get("policy_tenure"),
                    insurer=summary_json.get("insurer"),
                    inclusion=json.dumps(summary_json.get("inclusions")),
                    exclusion=json.dumps(summary_json.get("exclusions")),
                    health_freebie=json.dumps(summary_json.get("health_freebie"))
                )
                db.session.add(h)

            else:
                m = MotorFetchedData(
                    granular_data_field_id=granular_id,
                    policy_start_date=summary_json.get("policy_start_date"),
                    policy_end_date=summary_json.get("policy_end_date"),
                    premiumamount=summary_json.get("premiumamount"),
                    idv=summary_json.get("idv"),
                    coverages=json.dumps(summary_json.get("coverages")),
                    insurer=summary_json.get("insurer"),
                    od_premium=summary_json.get("od_premium"),
                    tp_premium=summary_json.get("tp_premium"),
                    veh_registration_no=summary_json.get("veh_registration_no"),
                    mfg_year=summary_json.get("mfg_year"),
                    veh_make=summary_json.get("veh_make"),
                    veh_model=summary_json.get("veh_model"),
                    fuel=summary_json.get("fuel"),
                    ncb=summary_json.get("ncb"),
                    package_type=summary_json.get("package_type"),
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

            llm_reply = asyncio.run(
                llm_chat_response(
                    model="mistral-medium-2505",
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