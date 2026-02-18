from app import db
from app.models.audit_log import AdminAuditLog
from flask import request


def log_admin_action(admin_id, action, details=None):
    """
    Log an admin action for audit trail.
    
    Args:
        admin_id: ID of the admin performing the action
        action: Description of the action (e.g., 'CREATE_FOOD', 'DELETE_USER')
        details: Optional dict with additional context
    """
    log = AdminAuditLog(
        admin_id=admin_id,
        action=action,
        details=details,
        ip=request.remote_addr if request else None,
        user_agent=str(request.user_agent) if request else None
    )
    db.session.add(log)
    db.session.commit()
    return log
