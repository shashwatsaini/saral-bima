from flask_jwt_extended import JWTManager
from .models import User, RefreshToken
from datetime import datetime


def init_jwt(jwt: JWTManager):
    """
    Call this in create_app():
        jwt = JWTManager(app)
        init_jwt(jwt)
    """

    @jwt.user_lookup_loader
    def user_lookup_callback(_jwt_header, jwt_data):
        """
        When @jwt_required is used, this fetches the user object.
        """
        identity = jwt_data.get("sub")
        if identity is None:
            return None

        try:
            user_id = int(identity)
        except:
            return None

        user = User.query.filter_by(user_id=user_id).first()
        return user

    @jwt.token_in_blocklist_loader
    def token_in_blocklist(_jwt_header, jwt_payload):
        if jwt_payload.get("type") != "refresh":
            return False

        jti = jwt_payload.get("jti")
        row = RefreshToken.query.filter_by(jti=jti).first()

        return (row is None) or row.revoked or (
            row.expires_at and row.expires_at < datetime.utcnow()
        )
