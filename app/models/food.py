from app import db
from datetime import datetime, timezone


class Food(db.Model):
    __tablename__ = 'foods'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(30), nullable=False)
    # BREAKFAST, LUNCH, SNACKS, DINNER, BEVERAGES
    price = db.Column(db.Float, nullable=False)

    # Nutritional Information
    calories = db.Column(db.Float, default=0)
    sugar_g = db.Column(db.Float, default=0)
    carbs_g = db.Column(db.Float, default=0)
    protein_g = db.Column(db.Float, default=0)
    fat_g = db.Column(db.Float, default=0)
    fiber_g = db.Column(db.Float, default=0)
    sodium_mg = db.Column(db.Float, default=0)
    iron_mg = db.Column(db.Float, default=0)
    allergens = db.Column(db.JSON, default=list)
    # e.g., ["gluten", "dairy", "nuts"]

    image_url = db.Column(db.String(500), nullable=True)
    available = db.Column(db.Boolean, default=True)
    stock_quantity = db.Column(db.Integer, default=100)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'price': self.price,
            'calories': self.calories,
            'sugar_g': self.sugar_g,
            'carbs_g': self.carbs_g,
            'protein_g': self.protein_g,
            'fat_g': self.fat_g,
            'fiber_g': self.fiber_g,
            'sodium_mg': self.sodium_mg,
            'iron_mg': self.iron_mg,
            'allergens': self.allergens,
            'image_url': self.image_url,
            'available': self.available,
            'stock_quantity': self.stock_quantity
        }

    def nutrition_vector(self):
        """Returns a numeric vector for ML feature input."""
        return [
            self.calories, self.sugar_g, self.carbs_g,
            self.protein_g, self.fat_g, self.fiber_g,
            self.sodium_mg, self.iron_mg
        ]

    def __repr__(self):
        return f'<Food {self.name}>'
