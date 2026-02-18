from flask import request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity, get_jwt
)
from app import db
from app.api import api_bp
from app.models.user import User
from app.utils.validators import validate_register


@api_bp.route('/auth/register', methods=['POST'])
def register():
    """Register a new user."""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    errors, cleaned = validate_register(data)
    if errors:
        return jsonify({'error': 'VALIDATION_ERROR', 'details': errors}), 400

    # Check if email already exists
    if User.query.filter_by(email=cleaned['email']).first():
        return jsonify({'error': 'CONFLICT', 'message': 'Email already registered'}), 409

    # Create user
    user = User(
        name=cleaned['name'],
        email=cleaned['email'],
        role=cleaned['role']
    )
    user.set_password(cleaned['password'])

    db.session.add(user)
    db.session.commit()

    # Generate tokens with role claim
    additional_claims = {'role': user.role}
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims=additional_claims
    )
    refresh_token = create_refresh_token(
        identity=str(user.id),
        additional_claims=additional_claims
    )

    return jsonify({
        'message': 'Registration successful',
        'token': access_token,
        'refresh_token': refresh_token,
        'user': user.to_dict()
    }), 201


@api_bp.route('/auth/login', methods=['POST'])
def login():
    """Login and get JWT tokens."""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'Email and password required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'UNAUTHORIZED', 'message': 'Invalid email or password'}), 401

    # Generate tokens with role claim
    additional_claims = {'role': user.role}
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims=additional_claims
    )
    refresh_token = create_refresh_token(
        identity=str(user.id),
        additional_claims=additional_claims
    )

    return jsonify({
        'message': 'Login successful',
        'token': access_token,
        'refresh_token': refresh_token,
        'user': user.to_dict()
    }), 200


@api_bp.route('/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current authenticated user's profile."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'NOT_FOUND', 'message': 'User not found'}), 404

    return jsonify({'user': user.to_dict()}), 200


@api_bp.route('/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Get a new access token using refresh token."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'NOT_FOUND', 'message': 'User not found'}), 404

    additional_claims = {'role': user.role}
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims=additional_claims
    )

    return jsonify({'token': access_token}), 200
