<<<<<<< HEAD
=======
# from apis.garage_api import garage_bp
# from apis.hospital_api import hospital_bp
# from apis.motorfetcheddata_api import motor_bp
# from apis.display_api import display_bp
# from apis.llm_api import llm_bp
# from apis.escalations_api import escalations_bp
# from apis.healthfetcheddata_api import health_bp
# from apis.faq_api import faq_bp
# from apis.auth_api import auth_bp


# from .apis.garage_api import garage_bp
# from .apis.hospital_api import hospital_bp
# from .apis.motorfetcheddata_api import motor_bp
# from .apis.display_api import display_bp
# from .apis.llm_api import llm_bp
# from .apis.escalations_api import escalations_bp
# from .apis.healthfetcheddata_api import health_bp
# from .apis.faq_api import faq_bp
# from .apis.auth_api import auth_bp

>>>>>>> 0af5586 (Integration-1 Implemented)
from .garage_api import garage_bp
from .hospital_api import hospital_bp
from .motorfetcheddata_api import motor_bp
from .display_api import display_bp
from .llm_api import llm_bp
from .escalations_api import escalations_bp
from .healthfetcheddata_api import health_bp
from .faq_api import faq_bp
from .auth_api import auth_bp

<<<<<<< HEAD
=======

>>>>>>> 0af5586 (Integration-1 Implemented)
def register_blueprint(app):
    app.register_blueprint(garage_bp, url_prefix='/api/garage')
    app.register_blueprint(hospital_bp, url_prefix='/api/hospital')
    app.register_blueprint(motor_bp, url_prefix='/api/motor')
    app.register_blueprint(display_bp, url_prefix='/api/display')
    app.register_blueprint(llm_bp, url_prefix='/api/llm')
    app.register_blueprint(escalations_bp, url_prefix='/api/escalations')
    app.register_blueprint(health_bp, url_prefix='/api/health')
    app.register_blueprint(faq_bp, url_prefix='/api/faqs')
    app.register_blueprint(auth_bp, url_prefix='/api/auth')

