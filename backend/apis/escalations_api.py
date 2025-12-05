# escalations_api.py
from flask import Blueprint, request, jsonify, current_app
from decimal import Decimal
from datetime import date, datetime
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import jwt_required, current_user
from ..rbac import role_required
from ..models import db, Escalation
from sqlalchemy import func
from flask_jwt_extended import jwt_required
from ..rbac import role_required

from ..models import db, Escalation #as Escalations

escalations_bp = Blueprint('escalations_bp', __name__)

# dynamic serializer
def serialize_model(obj):
    out = {}
    for col in obj.__table__.columns:
        val = getattr(obj, col.name)
        if val is None:
            out[col.name] = None
            continue
        if isinstance(val, (date, datetime)):
            out[col.name] = val.isoformat()
        elif isinstance(val, Decimal):
            try:
                out[col.name] = float(val)
            except Exception:
                out[col.name] = str(val)
        else:
            out[col.name] = val
    return out

# writable columns (exclude primary keys)
def get_writable_columns():
    pk_names = {c.name for c in Escalation.__table__.primary_key.columns}
    return [c.name for c in Escalation.__table__.columns if c.name not in pk_names]

# STATS endpoint
@escalations_bp.route("/stats", methods=["GET"])
# @jwt_required()
# @role_required(["admin"])
def escalation_stats():
    try:
        total = db.session.query(func.count(Escalation.escalation_id)).scalar() or 0
        open_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Open").scalar() or 0
        closed_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Closed").scalar() or 0
        resolved_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Resolved").scalar() or 0

        return jsonify({
            "total_escalations": total,
            "open_escalations": open_count,
            "closed_escalations": closed_count,
            "resolved_escalations": resolved_count
        }), 200

    except Exception as e:
        current_app.logger.exception("Error in escalation_stats")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# LIST (supports filtering by any existing column via query params)
@escalations_bp.route('/get/all', methods=['GET'])
def list_escalations():
    q = Escalation.query
    args = request.args
    columns = {c.name for c in Escalation.__table__.columns}
    for k, v in args.items():
        if k in columns:
            q = q.filter(getattr(Escalation, k) == v)
    results = q.all()
    return jsonify([serialize_model(r) for r in results]), 200

from sqlalchemy import func

@escalations_bp.route("/escalations/stats", methods=["GET"])
@jwt_required()
@role_required(["admin"])      # or whoever should access
def escalation_stats():
    try:
        total = db.session.query(func.count(Escalation.escalation_id)).scalar()

        open_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Open").scalar()

        closed_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Closed").scalar()

        investigating_count = db.session.query(func.count(Escalation.escalation_id))\
            .filter(Escalation.current_status == "Investigating").scalar()

        return jsonify({
            "total_escalations": total,
            "open_escalations": open_count,
            "closed_escalations": closed_count,
            "investigating_escalations": investigating_count
        }), 200

    except Exception as e:
        current_app.logger.exception("Error in escalation_stats")
        return jsonify({"error": "Server error", "details": str(e)}), 500


# GET single (assumes integer primary key)
@escalations_bp.route('/get/<int:eid>', methods=['GET'])
def get_escalation(eid):
    obj = Escalation.query.get(eid)
    if not obj:
        return jsonify({"error": "Escalation record not found"}), 404
    return jsonify(serialize_model(obj)), 200

# POST create
@escalations_bp.route('/create', methods=['POST'])
def create_escalation():
    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    writable = set(get_writable_columns())
    data = {k: payload.get(k) for k in writable if k in payload}

    # best-effort parsing using column types
    columns = {c.name: c for c in Escalation.__table__.columns}
    for name, val in list(data.items()):
        if val is None:
            continue
        col = columns.get(name)
        if col is None:
            continue
        t = str(col.type).lower()
        # date-like
        if 'date' in t or 'datetime' in t or 'timestamp' in t:
            try:
                data[name] = datetime.fromisoformat(str(val)).date()
            except Exception:
                return jsonify({"error": f"{name} must be ISO date string (YYYY-MM-DD)"}), 400
        # numeric-like
        elif 'numeric' in t or 'decimal' in t or 'float' in t or 'int' in t or 'integer' in t:
            try:
                if not isinstance(val, (int, float, Decimal)):
                    data[name] = Decimal(str(val))
            except Exception:
                return jsonify({"error": f"{name} must be numeric"}), 400
        # otherwise leave as-is

    try:
        obj = Escalation(**data)
        db.session.add(obj)
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError creating Escalation")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error creating Escalation")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_model(obj)), 201

# PUT/PATCH update (partial allowed)
@escalations_bp.route('/update/<int:eid>', methods=['PUT', 'PATCH'])
def update_escalation(eid):
    obj = Escalation.query.get(eid)
    if not obj:
        return jsonify({"error": "Escalation record not found"}), 404

    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    writable = set(get_writable_columns())
    columns = {c.name: c for c in Escalation.__table__.columns}

    for key, val in payload.items():
        if key not in writable:
            continue
        if val is None:
            setattr(obj, key, None)
            continue

        col = columns.get(key)
        if col is None:
            setattr(obj, key, val)
            continue
        t = str(col.type).lower()
        if 'date' in t or 'datetime' in t or 'timestamp' in t:
            try:
                setattr(obj, key, datetime.fromisoformat(str(val)).date())
                continue
            except Exception:
                return jsonify({"error": f"{key} must be ISO date string (YYYY-MM-DD)"}), 400
        if 'numeric' in t or 'decimal' in t or 'float' in t or 'int' in t or 'integer' in t:
            try:
                if not isinstance(val, (int, float, Decimal)):
                    setattr(obj, key, Decimal(str(val)))
                else:
                    setattr(obj, key, val)
                continue
            except Exception:
                return jsonify({"error": f"{key} must be numeric"}), 400

        setattr(obj, key, val)

    try:
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError updating Escalation")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error updating Escalation")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_model(obj)), 200

# DELETE
@escalations_bp.route('/delete/<int:eid>', methods=['DELETE'])
def delete_escalation(eid):
    obj = Escalation.query.get(eid)
    if not obj:
        return jsonify({"error": "Escalation record not found"}), 404
    try:
        db.session.delete(obj)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error deleting Escalation")
        return jsonify({"error": "Server error", "details": str(e)}), 500
    return jsonify({"message": "Deleted"}), 200
