from flask import jsonify


def register_error_handlers(app):
    """Register centralized error handlers on the Flask app."""

    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({
            'error': 'VALIDATION_ERROR',
            'message': str(e.description) if hasattr(e, 'description') else 'Bad request'
        }), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({
            'error': 'UNAUTHORIZED',
            'message': 'Authentication required'
        }), 401

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({
            'error': 'FORBIDDEN',
            'message': 'You do not have permission to access this resource'
        }), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({
            'error': 'NOT_FOUND',
            'message': 'Resource not found'
        }), 404

    @app.errorhandler(409)
    def conflict(e):
        return jsonify({
            'error': 'CONFLICT',
            'message': str(e.description) if hasattr(e, 'description') else 'Conflict'
        }), 409

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({
            'error': 'INTERNAL_ERROR',
            'message': 'An unexpected error occurred'
        }), 500
