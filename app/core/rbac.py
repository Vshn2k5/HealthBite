from functools import wraps
from flask_jwt_extended import get_jwt, verify_jwt_in_request
from flask import jsonify


def require_role(*roles):
    """
    RBAC decorator for Flask endpoints.
    Usage: @require_role("ADMIN") or @require_role("ADMIN", "SUPER_ADMIN")
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            user_role = claims.get('role', 'USER')
            if user_role not in roles:
                return jsonify({
                    'error': 'FORBIDDEN',
                    'message': f'Access denied. Required role: {", ".join(roles)}'
                }), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator
