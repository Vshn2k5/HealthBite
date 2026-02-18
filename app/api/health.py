from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.api import api_bp
from app.models.user import User
from app.models.health_profile import HealthProfile, DiseaseMetric
from app.utils.validators import (
    validate_health_profile, VALID_DISEASES,
    VALID_SEVERITY, CLINICAL_RANGES
)
from app.utils.helpers import calculate_risk_score


@api_bp.route('/health/profile', methods=['GET'])
@jwt_required()
def get_health_profile():
    """Get current user's health profile with disease metrics."""
    user_id = int(get_jwt_identity())
    profile = HealthProfile.query.filter_by(user_id=user_id).first()

    if not profile:
        return jsonify({'message': 'Health profile not yet created', 'profile': None}), 200

    diseases = DiseaseMetric.query.filter_by(user_id=user_id).all()

    # Calculate risk scores for each disease
    disease_data = []
    for d in diseases:
        risk_score, explanation = calculate_risk_score(
            d.disease_name, d.metrics, CLINICAL_RANGES
        )
        entry = d.to_dict()
        entry['risk_score'] = risk_score
        entry['risk_explanation'] = explanation
        disease_data.append(entry)

    return jsonify({
        'profile': profile.to_dict(),
        'diseases': disease_data,
        'clinical_ranges': CLINICAL_RANGES
    }), 200


@api_bp.route('/health/profile', methods=['POST'])
@jwt_required()
def create_health_profile():
    """Create health profile for the current user."""
    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    # Check if profile already exists
    existing = HealthProfile.query.filter_by(user_id=user_id).first()
    if existing:
        return jsonify({'error': 'CONFLICT', 'message': 'Health profile already exists. Use PUT to update.'}), 409

    errors, cleaned = validate_health_profile(data)
    if errors:
        return jsonify({'error': 'VALIDATION_ERROR', 'details': errors}), 400

    # Create profile
    profile = HealthProfile(user_id=user_id, **cleaned)
    profile.calculate_bmi()
    db.session.add(profile)

    # Handle diseases
    diseases_data = data.get('diseases', [])
    _save_diseases(user_id, diseases_data)

    # Mark profile as completed
    user = User.query.get(user_id)
    user.health_profile_completed = True

    db.session.commit()

    return jsonify({
        'message': 'Health profile created',
        'profile': profile.to_dict(),
        'health_profile_completed': True
    }), 201


@api_bp.route('/health/profile', methods=['PUT'])
@jwt_required()
def update_health_profile():
    """Update existing health profile."""
    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    profile = HealthProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        return jsonify({'error': 'NOT_FOUND', 'message': 'Health profile not found. Use POST to create.'}), 404

    errors, cleaned = validate_health_profile(data)
    if errors:
        return jsonify({'error': 'VALIDATION_ERROR', 'details': errors}), 400

    # Update fields
    for key, value in cleaned.items():
        setattr(profile, key, value)
    profile.calculate_bmi()

    # Update diseases
    diseases_data = data.get('diseases', [])
    # Clear old diseases and save new ones
    DiseaseMetric.query.filter_by(user_id=user_id).delete()
    _save_diseases(user_id, diseases_data)

    db.session.commit()

    return jsonify({
        'message': 'Health profile updated',
        'profile': profile.to_dict()
    }), 200


@api_bp.route('/health/risk-preview', methods=['POST'])
@jwt_required()
def risk_preview():
    """
    Live risk preview — calculates risk scores without saving.
    Used by the frontend for real-time gauge updates.
    """
    data = request.get_json()
    diseases = data.get('diseases', [])

    results = []
    for d in diseases:
        disease_name = d.get('disease_name', '').upper()
        metrics = d.get('metrics', {})

        if disease_name not in CLINICAL_RANGES:
            continue

        risk_score, explanation = calculate_risk_score(
            disease_name, metrics, CLINICAL_RANGES
        )
        results.append({
            'disease_name': disease_name,
            'risk_score': risk_score,
            'risk_explanation': explanation,
            'severity': _classify_severity(risk_score)
        })

    return jsonify({'risk_results': results}), 200


def _save_diseases(user_id, diseases_data):
    """Helper to save disease metrics."""
    for d in diseases_data:
        disease_name = d.get('disease_name', '').upper()
        if disease_name not in VALID_DISEASES:
            continue

        metric = DiseaseMetric(
            user_id=user_id,
            disease_name=disease_name,
            metrics=d.get('metrics', {}),
            severity_level=d.get('severity_level', 'MODERATE').upper()
        )
        db.session.add(metric)


def _classify_severity(risk_score):
    """Auto-classify severity from risk score."""
    if risk_score <= 30:
        return 'MILD'
    elif risk_score <= 65:
        return 'MODERATE'
    else:
        return 'SEVERE'
