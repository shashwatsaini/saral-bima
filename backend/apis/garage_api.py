# garage_api.py
from flask import Blueprint, request, jsonify, current_app
from ..models import db, Garage
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import jwt_required
from ..rbac import role_required

garage_bp = Blueprint('garage_bp', __name__)

def serialize_garage(g: Garage):
    return {
        "garage_id": g.garage_id,
        "garage_name": g.garage_name,
        "garage_owner": g.garage_owner,
        "garage_owner_mail": g.garage_owner_mail,
        "garage_city": g.garage_city,
        "garage_pincode": g.garage_pincode,
        "garage_state": g.garage_state
    }

# GET /api/garage/  -> list garages (optional filters: city, state, pincode)
@garage_bp.route('/', methods=['GET'])
@jwt_required()
@role_required(["customer"])
def list_garages():
    try:
        q = Garage.query
        args = request.args
        if 'garage_city' in args:
            q = q.filter_by(garage_city=args.get('garage_city'))
<<<<<<< HEAD
        if 'garage_state' in args:
=======
        if '' in args:
>>>>>>> 0af5586 (Integration-1 Implemented)
            q = q.filter_by(garage_state=args.get('garage_state'))
        if 'garage_pincode' in args:
            q = q.filter_by(garage_pincode=args.get('garage_pincode'))

        results = q.all()
        return jsonify([serialize_garage(g) for g in results]), 200
    except Exception as e:
        current_app.logger.exception("Error in list_garages")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# GET /api/garage/<int:id> -> single garage
@garage_bp.route('/<int:gid>', methods=['GET'])
@jwt_required()
@role_required(["customer"])
def get_garage(gid):
    try:
        g = Garage.query.get(gid)
        if not g:
            return jsonify({"error": "Garage not found"}), 404
        return jsonify(serialize_garage(g)), 200
    except Exception as e:
        current_app.logger.exception("Error in get_garage")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# POST /api/garage/ -> create a garage
@garage_bp.route('/', methods=['POST'])
@jwt_required()
@role_required(["admin"])
def create_garage():
    try:
        payload = request.get_json()
        if not payload:
            return jsonify({"error": "JSON body required"}), 400

        # whitelist fields that can be supplied by client
        allowed = {
            "garage_name", "garage_owner", "garage_owner_mail",
            "garage_city", "garage_pincode", "garage_state"
        }
        data = {k: payload.get(k) for k in allowed if k in payload}

        # basic validation
        if 'garage_name' not in data or not data.get('garage_name'):
            return jsonify({"error": "garage_name is required"}), 400

        try:
            obj = Garage(**data)
            db.session.add(obj)
            db.session.commit()
        except IntegrityError as e:
            db.session.rollback()
            current_app.logger.exception("IntegrityError creating Garage")
            return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error creating Garage")
            return jsonify({"error": "Server error", "details": str(e)}), 500

        return jsonify(serialize_garage(obj)), 201
    except Exception as e:
        current_app.logger.exception("Error in create_garage")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# PUT/PATCH /api/garage/<int:id> -> update garage (partial allowed)
@garage_bp.route('/<int:gid>', methods=['PUT', 'PATCH'])
@jwt_required()
@role_required(["admin"])
def update_garage(gid):
    try:
        obj = Garage.query.get(gid)
        if not obj:
            return jsonify({"error": "Garage not found"}), 404

        payload = request.get_json()
        if not payload:
            return jsonify({"error": "JSON body required"}), 400

        allowed = {
            "garage_name", "garage_owner", "garage_owner_mail",
            "garage_city", "garage_pincode", "garage_state"
        }

        for key in allowed:
            if key in payload:
                setattr(obj, key, payload.get(key))

        try:
            db.session.commit()
        except IntegrityError as e:
            db.session.rollback()
            current_app.logger.exception("IntegrityError updating Garage")
            return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error updating Garage")
            return jsonify({"error": "Server error", "details": str(e)}), 500

        return jsonify(serialize_garage(obj)), 200
    except Exception as e:
        current_app.logger.exception("Error in update_garage")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# DELETE /api/garage/<int:id>
@garage_bp.route('/<int:gid>', methods=['DELETE'])
@jwt_required()
@role_required(["admin"])
def delete_garage(gid):
    try:
        obj = Garage.query.get(gid)
        if not obj:
            return jsonify({"error": "Garage not found"}), 404
        try:
            db.session.delete(obj)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error deleting Garage")
            return jsonify({"error": "Server error", "details": str(e)}), 500
        return jsonify({"message": "Deleted"}), 200
    except Exception as e:
        current_app.logger.exception("Error in delete_garage")
        return jsonify({"error": "Server error", "details": str(e)}), 500
