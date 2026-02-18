"""Input validation helpers for the HealthBite API."""


VALID_ROLES = ('USER', 'ADMIN', 'SUPER_ADMIN')
VALID_GENDERS = ('MALE', 'FEMALE', 'OTHER')
VALID_ACTIVITY_LEVELS = ('SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE')
VALID_FOOD_CATEGORIES = ('BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER', 'BEVERAGES')
VALID_DISEASES = ('DIABETES', 'HYPERTENSION', 'THYROID', 'ANEMIA', 'CHOLESTEROL', 'OBESITY')
VALID_SEVERITY = ('MILD', 'MODERATE', 'SEVERE')
VALID_ORDER_STATUS = ('PENDING', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED')


# Clinical value safe ranges (for UI warnings)
CLINICAL_RANGES = {
    'DIABETES': {
        'hba1c': {'min': 4.0, 'max': 14.0, 'safe_max': 7.0, 'unit': '%'},
        'fasting_glucose': {'min': 50, 'max': 400, 'safe_max': 130, 'unit': 'mg/dL'},
    },
    'HYPERTENSION': {
        'systolic': {'min': 70, 'max': 250, 'safe_max': 130, 'unit': 'mmHg'},
        'diastolic': {'min': 40, 'max': 150, 'safe_max': 85, 'unit': 'mmHg'},
    },
    'CHOLESTEROL': {
        'ldl': {'min': 30, 'max': 300, 'safe_max': 130, 'unit': 'mg/dL'},
        'hdl': {'min': 15, 'max': 100, 'safe_min': 40, 'unit': 'mg/dL'},
    },
    'THYROID': {
        'tsh': {'min': 0.1, 'max': 20.0, 'safe_min': 0.4, 'safe_max': 4.0, 'unit': 'mIU/L'},
    },
    'ANEMIA': {
        'hemoglobin': {'min': 3.0, 'max': 20.0, 'safe_min': 12.0, 'unit': 'g/dL'},
        'iron': {'min': 10, 'max': 300, 'safe_min': 60, 'unit': 'µg/dL'},
    }
}


def validate_register(data):
    """Validate registration input. Returns (errors_list, None) or (None, cleaned_data)."""
    errors = []
    if not data.get('name') or len(data['name'].strip()) < 2:
        errors.append('Name must be at least 2 characters')
    if not data.get('email'):
        errors.append('Email is required')
    if not data.get('password') or len(data['password']) < 6:
        errors.append('Password must be at least 6 characters')

    if errors:
        return errors, None

    return None, {
        'name': data['name'].strip(),
        'email': data['email'].strip().lower(),
        'password': data['password'],
        'role': data.get('role', 'USER').upper()
    }


def validate_health_profile(data):
    """Validate health profile input."""
    errors = []
    if not data.get('age') or not isinstance(data['age'], (int, float)) or data['age'] < 1:
        errors.append('Valid age is required')
    if data.get('gender', '').upper() not in VALID_GENDERS:
        errors.append(f'Gender must be one of: {", ".join(VALID_GENDERS)}')
    if not data.get('height_cm') or data['height_cm'] < 50 or data['height_cm'] > 300:
        errors.append('Height must be between 50-300 cm')
    if not data.get('weight_kg') or data['weight_kg'] < 10 or data['weight_kg'] > 500:
        errors.append('Weight must be between 10-500 kg')

    activity = data.get('activity_level', 'MODERATE').upper()
    if activity not in VALID_ACTIVITY_LEVELS:
        errors.append(f'Activity level must be one of: {", ".join(VALID_ACTIVITY_LEVELS)}')

    if errors:
        return errors, None

    return None, {
        'age': int(data['age']),
        'gender': data['gender'].upper(),
        'height_cm': float(data['height_cm']),
        'weight_kg': float(data['weight_kg']),
        'activity_level': activity
    }


def validate_food(data):
    """Validate food item input."""
    errors = []
    if not data.get('name'):
        errors.append('Food name is required')
    if data.get('category', '').upper() not in VALID_FOOD_CATEGORIES:
        errors.append(f'Category must be one of: {", ".join(VALID_FOOD_CATEGORIES)}')
    if not data.get('price') or float(data.get('price', 0)) <= 0:
        errors.append('Price must be greater than 0')

    if errors:
        return errors, None

    return None, {
        'name': data['name'].strip(),
        'category': data['category'].upper(),
        'price': float(data['price']),
        'calories': float(data.get('calories', 0)),
        'sugar_g': float(data.get('sugar_g', 0)),
        'carbs_g': float(data.get('carbs_g', 0)),
        'protein_g': float(data.get('protein_g', 0)),
        'fat_g': float(data.get('fat_g', 0)),
        'fiber_g': float(data.get('fiber_g', 0)),
        'sodium_mg': float(data.get('sodium_mg', 0)),
        'iron_mg': float(data.get('iron_mg', 0)),
        'allergens': data.get('allergens', []),
        'image_url': data.get('image_url'),
        'available': data.get('available', True),
        'stock_quantity': int(data.get('stock_quantity', 100))
    }
