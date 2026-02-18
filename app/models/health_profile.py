from app import db
from datetime import datetime, timezone


class HealthProfile(db.Model):
    __tablename__ = 'health_profiles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    age = db.Column(db.Integer, nullable=False)
    gender = db.Column(db.String(10), nullable=False)  # MALE, FEMALE, OTHER
    height_cm = db.Column(db.Float, nullable=False)
    weight_kg = db.Column(db.Float, nullable=False)
    bmi = db.Column(db.Float)
    activity_level = db.Column(db.String(20), default='MODERATE')
    # SEDENTARY, LIGHT, MODERATE, ACTIVE, VERY_ACTIVE
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))

    def calculate_bmi(self):
        """BMI = weight(kg) / height(m)^2"""
        if self.height_cm and self.weight_kg:
            height_m = self.height_cm / 100
            self.bmi = round(self.weight_kg / (height_m ** 2), 2)
        return self.bmi

    def calculate_bmr(self):
        """Mifflin-St Jeor Equation"""
        if self.gender == 'MALE':
            bmr = 10 * self.weight_kg + 6.25 * self.height_cm - 5 * self.age + 5
        else:
            bmr = 10 * self.weight_kg + 6.25 * self.height_cm - 5 * self.age - 161

        multipliers = {
            'SEDENTARY': 1.2,
            'LIGHT': 1.375,
            'MODERATE': 1.55,
            'ACTIVE': 1.725,
            'VERY_ACTIVE': 1.9
        }
        tdee = bmr * multipliers.get(self.activity_level, 1.55)
        return round(bmr, 2), round(tdee, 2)

    def to_dict(self):
        bmr, tdee = self.calculate_bmr()
        return {
            'id': self.id,
            'user_id': self.user_id,
            'age': self.age,
            'gender': self.gender,
            'height_cm': self.height_cm,
            'weight_kg': self.weight_kg,
            'bmi': self.bmi,
            'bmr': bmr,
            'tdee': tdee,
            'activity_level': self.activity_level,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class DiseaseMetric(db.Model):
    __tablename__ = 'disease_metrics'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    disease_name = db.Column(db.String(50), nullable=False)
    # e.g., DIABETES, HYPERTENSION, THYROID, ANEMIA, CHOLESTEROL, OBESITY
    metrics = db.Column(db.JSON, nullable=True)
    # e.g., {"hba1c": 7.2, "fasting_glucose": 130} for Diabetes
    # e.g., {"systolic": 140, "diastolic": 90} for Hypertension
    severity_level = db.Column(db.String(20), default='MODERATE')
    # MILD, MODERATE, SEVERE
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'disease_name': self.disease_name,
            'metrics': self.metrics,
            'severity_level': self.severity_level,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
