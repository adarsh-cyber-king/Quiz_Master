import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from flask_login import LoginManager
from flask_wtf.csrf import CSRFProtect
import logging

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

class Base(DeclarativeBase):
    pass

# Initialize extensions that need to be accessible across the app
db = SQLAlchemy(model_class=Base)
login_manager = LoginManager()

def create_app():
    app = Flask(__name__)
    app.secret_key = os.environ.get("SESSION_SECRET", "quiz_master_secret_key")
    csrf = CSRFProtect(app)  # Added CSRF protection

    # Configure database
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///instance/quiz_master.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    # Initialize extensions
    db.init_app(app)
    login_manager.init_app(app)
    login_manager.login_view = 'auth.login'

    @login_manager.user_loader
    def load_user(user_id):
        from models import User
        return User.query.get(int(user_id))

    with app.app_context():
        # Import models and create tables
        from models import User, Subject, Chapter, Quiz, Question, Score
        db.create_all()

        # Create admin user if not exists
        admin = User.query.filter_by(email="admin@quizmaster.com").first()
        if not admin:
            logger.info("Creating admin user...")
            admin = User(
                email="admin@quizmaster.com",
                username="admin",
                full_name="Quiz Master Admin",
                is_admin=True
            )
            admin.set_password("admin123")
            try:
                db.session.add(admin)
                db.session.commit()
                logger.info("Admin user created successfully")
            except Exception as e:
                db.session.rollback()
                logger.error(f"Error creating admin user: {e}")
        else:
            logger.info("Admin user already exists")

        # Import and register blueprints
        from routes import auth_bp, admin_bp, user_bp
        app.register_blueprint(auth_bp)
        app.register_blueprint(admin_bp, url_prefix='/admin')
        app.register_blueprint(user_bp, url_prefix='/user')

    return app

if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)