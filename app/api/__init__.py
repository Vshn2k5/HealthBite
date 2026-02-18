from flask import Blueprint

api_bp = Blueprint('api', __name__)

# Import all route modules to register them on the blueprint
from app.api import auth, health, food
