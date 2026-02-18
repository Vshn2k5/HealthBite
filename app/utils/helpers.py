"""General utility helpers."""
from datetime import datetime


def get_meal_time():
    """Determine current meal time based on hour of day."""
    hour = datetime.now().hour
    if 6 <= hour < 11:
        return 'BREAKFAST'
    elif 11 <= hour < 15:
        return 'LUNCH'
    elif 15 <= hour < 18:
        return 'SNACKS'
    else:
        return 'DINNER'


def calculate_risk_score(disease_name, metrics, clinical_ranges):
    """
    Calculate a 0-100 risk score based on how far clinical values
    deviate from safe ranges.
    
    Returns: (score, explanation)
    """
    if not metrics or disease_name not in clinical_ranges:
        return 0, 'No data available'

    ranges = clinical_ranges[disease_name]
    total_risk = 0
    explanations = []
    metric_count = 0

    for key, value in metrics.items():
        if key not in ranges:
            continue
        r = ranges[key]
        metric_count += 1

        safe_max = r.get('safe_max')
        safe_min = r.get('safe_min')

        if safe_max and value > safe_max:
            deviation = (value - safe_max) / (r['max'] - safe_max) * 100
            risk = min(deviation, 100)
            total_risk += risk
            explanations.append(f'{key} is {value}{r["unit"]} (above safe max {safe_max})')
        elif safe_min and value < safe_min:
            deviation = (safe_min - value) / (safe_min - r['min']) * 100
            risk = min(deviation, 100)
            total_risk += risk
            explanations.append(f'{key} is {value}{r["unit"]} (below safe min {safe_min})')

    if metric_count == 0:
        return 0, 'No recognized metrics'

    avg_risk = round(total_risk / metric_count, 1)
    explanation = '; '.join(explanations) if explanations else 'All values within safe range'

    return min(avg_risk, 100), explanation
