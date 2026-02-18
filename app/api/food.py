from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.api import api_bp
from app.models.food import Food
from app.core.rbac import require_role
from app.core.audit import log_admin_action
from app.utils.validators import validate_food


# ─── Public Food Endpoints ───────────────────────────────────

@api_bp.route('/foods', methods=['GET'])
@jwt_required()
def get_foods():
    """Get all food items. Supports filtering by category and availability."""
    category = request.args.get('category', '').upper()
    available_only = request.args.get('available', 'true').lower() == 'true'
    search = request.args.get('search', '').strip()

    query = Food.query

    if category:
        query = query.filter_by(category=category)
    if available_only:
        query = query.filter_by(available=True)
    if search:
        query = query.filter(Food.name.ilike(f'%{search}%'))

    foods = query.order_by(Food.name).all()

    return jsonify({
        'foods': [f.to_dict() for f in foods],
        'count': len(foods)
    }), 200


@api_bp.route('/foods/<int:food_id>', methods=['GET'])
@jwt_required()
def get_food(food_id):
    """Get a single food item by ID."""
    food = Food.query.get(food_id)
    if not food:
        return jsonify({'error': 'NOT_FOUND', 'message': 'Food item not found'}), 404

    return jsonify({'food': food.to_dict()}), 200


# ─── Admin Food Management ───────────────────────────────────

@api_bp.route('/admin/foods', methods=['POST'])
@require_role('ADMIN', 'SUPER_ADMIN')
def create_food():
    """Create a new food item (Admin only)."""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    errors, cleaned = validate_food(data)
    if errors:
        return jsonify({'error': 'VALIDATION_ERROR', 'details': errors}), 400

    food = Food(**cleaned)
    db.session.add(food)
    db.session.commit()

    # Audit log
    admin_id = int(get_jwt_identity())
    log_admin_action(admin_id, 'CREATE_FOOD', {'food_id': food.id, 'name': food.name})

    return jsonify({
        'message': 'Food item created',
        'food': food.to_dict()
    }), 201


@api_bp.route('/admin/foods/<int:food_id>', methods=['PUT'])
@require_role('ADMIN', 'SUPER_ADMIN')
def update_food(food_id):
    """Update an existing food item (Admin only)."""
    food = Food.query.get(food_id)
    if not food:
        return jsonify({'error': 'NOT_FOUND', 'message': 'Food item not found'}), 404

    data = request.get_json()
    if not data:
        return jsonify({'error': 'VALIDATION_ERROR', 'message': 'No data provided'}), 400

    errors, cleaned = validate_food(data)
    if errors:
        return jsonify({'error': 'VALIDATION_ERROR', 'details': errors}), 400

    for key, value in cleaned.items():
        setattr(food, key, value)

    db.session.commit()

    # Audit log
    admin_id = int(get_jwt_identity())
    log_admin_action(admin_id, 'UPDATE_FOOD', {'food_id': food.id, 'name': food.name})

    return jsonify({
        'message': 'Food item updated',
        'food': food.to_dict()
    }), 200


@api_bp.route('/admin/foods/<int:food_id>', methods=['DELETE'])
@require_role('ADMIN', 'SUPER_ADMIN')
def delete_food(food_id):
    """Delete a food item (Admin only)."""
    food = Food.query.get(food_id)
    if not food:
        return jsonify({'error': 'NOT_FOUND', 'message': 'Food item not found'}), 404

    food_name = food.name
    db.session.delete(food)
    db.session.commit()

    # Audit log
    admin_id = int(get_jwt_identity())
    log_admin_action(admin_id, 'DELETE_FOOD', {'food_id': food_id, 'name': food_name})

    return jsonify({'message': f'Food item "{food_name}" deleted'}), 200
