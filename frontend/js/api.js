/**
 * HealthBite — API Client
 * Centralized API wrapper with JWT handling
 */
const API = {
    BASE_URL: '/api',

    /** Get stored JWT token */
    getToken() {
        return localStorage.getItem('token');
    },

    /** Get stored user */
    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    /** Save auth data */
    saveAuth(data) {
        localStorage.setItem('token', data.token);
        if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
    },

    /** Clear auth data */
    clearAuth() {
        localStorage.removeItem('token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
    },

    /** Check if user is authenticated */
    isAuthenticated() {
        return !!this.getToken();
    },

    /** Redirect based on role */
    redirectByRole(user) {
        if (!user) return;
        if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
            window.location.href = '/static/pages/admin-foods.html';
        } else if (!user.health_profile_completed) {
            window.location.href = '/static/pages/health-profile.html';
        } else {
            window.location.href = '/static/pages/recommendations.html';
        }
    },

    /** Generic fetch wrapper with auth headers */
    async request(endpoint, options = {}) {
        const url = `${this.BASE_URL}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            const data = await response.json();

            if (response.status === 401) {
                this.clearAuth();
                window.location.href = '/static/pages/login.html';
                return null;
            }

            return { ok: response.ok, status: response.status, data };
        } catch (error) {
            console.error('API Error:', error);
            return { ok: false, status: 0, data: { error: 'NETWORK_ERROR', message: 'Connection failed' } };
        }
    },

    /** Convenience methods */
    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    post(endpoint, body) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

    put(endpoint, body) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};


/**
 * UI Helpers
 */
const UI = {
    /** Show an alert message */
    showAlert(container, message, type = 'error') {
        const icons = { success: '✓', error: '✕', warning: '⚠' };
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;

        // Remove existing alerts
        container.querySelectorAll('.alert').forEach(a => a.remove());
        container.prepend(alert);

        if (type === 'success') {
            setTimeout(() => alert.remove(), 4000);
        }
    },

    /** Show loading state on a button */
    setButtonLoading(btn, loading) {
        if (loading) {
            btn.dataset.originalText = btn.textContent;
            btn.innerHTML = '<span class="spinner"></span>';
            btn.disabled = true;
        } else {
            btn.textContent = btn.dataset.originalText || 'Submit';
            btn.disabled = false;
        }
    },

    /** Protect a page — redirect to login if not authenticated */
    requireAuth() {
        if (!API.isAuthenticated()) {
            window.location.href = '/static/pages/login.html';
            return false;
        }
        return true;
    },

    /** Protect admin pages */
    requireAdmin() {
        const user = API.getUser();
        if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN')) {
            window.location.href = '/static/pages/login.html';
            return false;
        }
        return true;
    }
};
