from flask import Blueprint, request, jsonify, make_response
<<<<<<< HEAD
from werkzeug.security import check_password_hash
=======
from werkzeug.security import check_password_hash, generate_password_hash
>>>>>>> 0af5586 (Integration-1 Implemented)
from datetime import datetime, timedelta, timezone

from flask_jwt_extended import (
    create_access_token, create_refresh_token, decode_token,
    get_jwt_identity, jwt_required
)

<<<<<<< HEAD
from backend.models import db, User, RefreshToken
=======
from ..models import db, User, RefreshToken
>>>>>>> 0af5586 (Integration-1 Implemented)

auth_bp = Blueprint("auth_api", __name__)


# -----------------------------
# Helper: Store Refresh Token
# -----------------------------
def store_refresh_jti(jti, user_id, expires_at):
    rt = RefreshToken(
        jti=jti,
        user_id=user_id,
        expires_at=expires_at,
        user_agent=request.headers.get("User-Agent", "")[:255],
        ip=request.headers.get("X-Forwarded-For", request.remote_addr)
    )
    db.session.add(rt)
    db.session.commit()
<<<<<<< HEAD

=======
    
# -----------------------------
# Sign Up
# -----------------------------

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    # role defaults to "user" if not provided
    role = data.get("role", "customer")
    # optional fields from request
    profile_picture = data.get("profile_picture")  # can be None
    preferred_language = data.get("preferred_language", "en")
    # explicit creation timestamp
    creation_date = datetime.utcnow()

    if not name or not email or not password:
        return {"message": "name, email and password are required"}, 400

    if User.query.filter_by(email=email).first():
        return {"message": "Email already registered"}, 409

    hashed = generate_password_hash(password)
    user = User(
        name=name,
        email=email,
        password=hashed,
        role=role,
        profile_picture=profile_picture,
        preferred_language=preferred_language,
        creation_date=creation_date
    )
    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": "User created",
        "user": {
            "user_id": user.user_id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "creation_date": user.creation_date.isoformat() if user.creation_date else None,
            "profile_picture": user.profile_picture,
            "preferred_language": user.preferred_language
        }
    }), 201
>>>>>>> 0af5586 (Integration-1 Implemented)

# -----------------------------
# Login
# -----------------------------
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return {"message": "Email and password required"}, 400

    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password, password):
        return {"message": "Invalid credentials"}, 401

    access_token = create_access_token(
        identity=str(user.user_id),
        additional_claims={"role": user.role},
        expires_delta=timedelta(minutes=30)
    )

    refresh_token = create_refresh_token(identity=str(user.user_id))

    # Store refresh token
    payload = decode_token(refresh_token)
    jti = payload["jti"]
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    store_refresh_jti(jti, user.user_id, expires_at)

    return jsonify({
        "user_id": user.user_id,
        "role": user.role,
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 200


# -----------------------------
# Refresh Token
# -----------------------------
@auth_bp.route("/refresh", methods=["POST"])
def refresh():
    data = request.get_json()
    token = data.get("refresh_token")

    if not token:
        return {"message": "Missing refresh token"}, 401

    try:
        decoded = decode_token(token)
    except:
        return {"message": "Invalid refresh token"}, 401

    jti = decoded.get("jti")
    user_id = decoded.get("sub")

    # Validate stored refresh token
    row = RefreshToken.query.filter_by(jti=jti, revoked=False).first()
    if not row:
        return {"message": "Token revoked/expired"}, 401

    # Revoke old
    row.revoked = True

    # Create new refresh token
    new_refresh = create_refresh_token(identity=user_id)
    new_payload = decode_token(new_refresh)
    new_jti = new_payload["jti"]
    new_expires = datetime.fromtimestamp(new_payload["exp"], tz=timezone.utc)

    store_refresh_jti(new_jti, int(user_id), new_expires)

    # New access token
    user = User.query.filter_by(user_id=user_id).first()
    access_token = create_access_token(
        identity=str(user.user_id),
        additional_claims={"role": user.role},
        expires_delta=timedelta(minutes=30)
    )

    db.session.commit()

    return jsonify({
        "access_token": access_token,
        "refresh_token": new_refresh
    }), 200


# -----------------------------
# Logout
# -----------------------------
@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    identity = get_jwt_identity()
    data = request.get_json()

    token = data.get("refresh_token")
    if not token:
        return {"message": "No refresh token provided"}, 400

    try:
        decoded = decode_token(token, allow_expired=True)
        jti = decoded.get("jti")
    except:
        jti = None

    if jti:
        row = RefreshToken.query.filter_by(jti=jti).first()
        if row:
            row.revoked = True
            db.session.commit()

    return {"message": "Logged out"}, 200
