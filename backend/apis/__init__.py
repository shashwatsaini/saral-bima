from .garage_api import garage_bp
from .hospital_api import hospital_bp
from .motorfetcheddata_api import motor_bp
#from .healthfetcheddata_api import health_bp

def register_blueprint(app):
    app.register_blueprint(garage_bp, url_prefix='/api/garage')
    app.register_blueprint(hospital_bp, url_prefix='/api/hospital')
    app.register_blueprint(motor_bp, url_prefix='/api/motor')
