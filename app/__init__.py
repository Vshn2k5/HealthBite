from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from app.config import Config
from datetime import timedelta

# Initialize Extensions
db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()


def create_app(config_class=Config):
    app = Flask(__name__,
                static_folder='../frontend',
                static_url_path='/static')
    app.config.from_object(config_class)

    # JWT configuration
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(minutes=15)
    app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=7)

    # Init Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})

    # Register error handlers
    from app.core.errors import register_error_handlers
    register_error_handlers(app)

    # Register API Blueprint
    from app.api import api_bp
    app.register_blueprint(api_bp, url_prefix='/api')

    # Import models so they are registered with SQLAlchemy
    from app.models import User, HealthProfile, DiseaseMetric, Food, Order, OrderItem, AdminAuditLog

    # Health check
    @app.route('/health')
    def health_check():
        return {'status': 'healthy', 'service': 'smart-canteen-backend'}

    # Root redirect to login
    @app.route('/')
    def root():
        from flask import redirect
        return redirect('/static/pages/login.html')

    # Create tables on first run (dev convenience)
    with app.app_context():
        db.create_all()

    return app


def make_celery(app):
    try:
        from celery import Celery
        celery = Celery(
            app.import_name,
            backend=app.config.get('CELERY_RESULT_BACKEND', 'redis://localhost:6379/0'),
            broker=app.config.get('CELERY_BROKER_URL', 'redis://localhost:6379/0')
        )
        celery.conf.update(app.config)

        class ContextTask(celery.Task):
            def __call__(self, *args, **kwargs):
                with app.app_context():
                    return self.run(*args, **kwargs)

        celery.Task = ContextTask
        return celery
    except ImportError:
        return None
