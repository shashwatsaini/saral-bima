from flask import Blueprint, jsonify, request
from ..models import db, Escalation, FAQ
from ..functions.faq_functions import generate_faqs_from_escalations
from ..functions.ai_functions import extract_json_from_response
import os
import asyncio

faq_bp = Blueprint("faq_api", __name__)


@faq_bp.route("/get", methods=["GET"])
def get_all_faqs():
    faqs = FAQ.query.order_by(FAQ.created_at.desc()).all()

    return jsonify([
        {
            "id": f.id,
            "question": f.question,
            "answer": f.answer,
            "source": f.source,
            "created_at": f.created_at
        }
        for f in faqs
    ]), 200


@faq_bp.route("/generate", methods=["POST"])
def generate_faqs():
    """
    This endpoint:
    1. Fetches all escalation text
    2. Passes them to the LLM function (placeholder)
    3. Stores generated FAQs in the database
    4. Returns the generated FAQs
    """

    # 1. Fetch escalation text from DB
    escalations = Escalation.query.all()
    escalation_texts = [e.escalation_text for e in escalations]

    if not escalation_texts:
        return jsonify({"message": "No escalations found to generate FAQs."}), 404

    # 2. Generate FAQs using LLM
    try:
        raw_faqs = asyncio.run(generate_faqs_from_escalations(
            model='mistral-medium-2505',
            api_key=os.getenv("MISTRAL_API_KEY"),
            escalation_texts=escalation_texts
        ))
        generated_faqs = extract_json_from_response(raw_faqs)
        if not isinstance(generated_faqs, list):
            if isinstance(generated_faqs, dict):
                for k, v in generated_faqs.items():
                    if isinstance(v, list):
                        generated_faqs = v
                        break
            if not isinstance(generated_faqs, list):
                generated_faqs = []
    except Exception as e:
        return jsonify({"error": f"Failed to generate FAQs: {str(e)}"}), 500

    # 3. Save new FAQs to DB
    new_faq_objs = []
    for faq in generated_faqs:
        faq_obj = FAQ(
            question=faq["question"],
            answer=faq["answer"],
            source="ai"
        )
        db.session.add(faq_obj)
        new_faq_objs.append(faq_obj)

    db.session.commit()

    # 4. Return the generated list
    return jsonify([
        {
            "id": faq.id,
            "question": faq.question,
            "answer": faq.answer,
            "source": faq.source,
            "created_at": faq.created_at
        }
        for faq in new_faq_objs
    ]), 201
