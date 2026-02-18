/**
 * Health Profile Logic
 * Extracted from health-profile.html
 */

document.addEventListener('DOMContentLoaded', () => { if (window.lucide) lucide.createIcons(); });
if (!UI.requireAuth()) throw new Error('Not authenticated');

const user = API.getUser();
const userInitial = document.getElementById('userInitial');
if (userInitial) userInitial.textContent = user?.name?.charAt(0)?.toUpperCase() || 'U';
const userName = document.getElementById('userName');
if (userName) userName.textContent = user?.name || 'User';
const userRole = document.getElementById('userRole');
if (userRole) userRole.textContent = user?.role || 'USER';

const selectedDiseases = new Set();
let isEditMode = false;

// ─── Disease Card Toggle ─────────────────────
document.querySelectorAll('.disease-card').forEach(card => {
    card.addEventListener('click', () => {
        const disease = card.dataset.disease;
        card.classList.toggle('selected');
        const panel = document.getElementById(`panel-${disease}`);
        if (selectedDiseases.has(disease)) {
            selectedDiseases.delete(disease);
            if (panel) panel.classList.add('hidden');
        } else {
            selectedDiseases.add(disease);
            if (panel) panel.classList.remove('hidden');
        }
        if (window.lucide) lucide.createIcons();
        updateRiskRing();
    });
});

// ─── BMI Live Calculation ────────────────────
['height', 'weight'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('input', () => {
            const h = parseFloat(document.getElementById('height').value);
            const w = parseFloat(document.getElementById('weight').value);
            if (h > 0 && w > 0) {
                const bmi = (w / ((h / 100) ** 2)).toFixed(1);
                const bmiVal = document.getElementById('bmiValue');
                if (bmiVal) bmiVal.textContent = bmi;

                let cat = 'Normal', color = '#10b981';
                if (bmi < 18.5) { cat = 'Underweight'; color = '#f59e0b'; }
                else if (bmi < 25) { cat = 'Normal'; color = '#10b981'; }
                else if (bmi < 30) { cat = 'Overweight'; color = '#f97316'; document.getElementById('bmiWarning')?.classList.remove('hidden'); }
                else { cat = 'Obese'; color = '#ef4444'; document.getElementById('bmiWarning')?.classList.remove('hidden'); }

                const label = document.getElementById('bmiLabel');
                if (label) {
                    label.textContent = cat;
                    label.style.background = color + '20';
                    label.style.color = color;
                    label.style.borderColor = color + '40';
                }

                if (bmi < 25) document.getElementById('bmiWarning')?.classList.add('hidden');
                updateRiskRing();
            }
        });
    }
});

// ─── Risk Ring Update ────────────────────────
function updateRiskRing() {
    let score = 0;
    const bmiVal = document.getElementById('bmiValue');
    const bmi = parseFloat(bmiVal ? bmiVal.textContent : 0);
    if (!isNaN(bmi)) {
        if (bmi < 18.5 || bmi > 30) score += 25;
        else if (bmi > 25) score += 10;
    }
    score += selectedDiseases.size * 12;
    // Count filled disease inputs
    document.querySelectorAll('.disease-input').forEach(input => {
        const panel = document.getElementById(`panel-${input.dataset.disease}`);
        if (input.value && panel && !panel.classList.contains('hidden')) score += 3;
    });
    score = Math.min(score, 100);

    const ring = document.getElementById('riskRing');
    if (ring) {
        const offset = 471 - (471 * score / 100);
        ring.setAttribute('stroke-dashoffset', offset);
        let color = '#10b981';
        if (score > 65) color = '#ef4444';
        else if (score > 30) color = '#f59e0b';
        ring.setAttribute('stroke', color);
    }

    const riskScoreVal = document.getElementById('riskScoreValue');
    if (riskScoreVal) {
        riskScoreVal.textContent = score;
        riskScoreVal.style.color = ring ? ring.getAttribute('stroke') : '#10b981';
    }
}

// ─── Load Existing Profile ───────────────────
async function loadProfile() {
    try {
        const res = await API.get('/health/profile');
        if (res.ok && res.data.profile) {
            isEditMode = true;
            const p = res.data.profile;
            const ageEl = document.getElementById('age');
            if (ageEl) ageEl.value = p.age;
            const genderEl = document.getElementById('gender');
            if (genderEl) genderEl.value = p.gender;
            const heightEl = document.getElementById('height');
            if (heightEl) {
                heightEl.value = p.height_cm;
                heightEl.dispatchEvent(new Event('input'));
            }
            const weightEl = document.getElementById('weight');
            if (weightEl) weightEl.value = p.weight_kg;
            const activityEl = document.getElementById('activity');
            if (activityEl) activityEl.value = p.activity_level || 'MODERATE';

            if (res.data.diseases) {
                res.data.diseases.forEach(d => {
                    const card = document.querySelector(`[data-disease="${d.disease_name}"]`);
                    if (card) card.click();
                    setTimeout(() => {
                        if (d.metrics) {
                            Object.entries(d.metrics).forEach(([key, val]) => {
                                const input = document.querySelector(`.disease-input[data-disease="${d.disease_name}"][data-key="${key}"]`);
                                if (input) input.value = val;
                            });
                        }
                    }, 100);
                });
                setTimeout(updateRiskRing, 200);
            }
            const statusText = document.getElementById('statusText');
            if (statusText) statusText.textContent = 'Profile loaded — edit and save';
        }
    } catch (e) {
        console.error('Error loading profile:', e);
    }
}
loadProfile();

// ─── Collect Diseases ────────────────────────
function collectDiseases() {
    const diseases = [];
    selectedDiseases.forEach(disease => {
        const metrics = {};
        document.querySelectorAll(`.disease-input[data-disease="${disease}"]`).forEach(input => {
            if (input.value) metrics[input.dataset.key] = parseFloat(input.value);
        });
        const severitySlider = document.querySelector(`.severity-slider[data-disease="${disease}"]`);
        const levels = ['MILD', 'MODERATE', 'SEVERE'];
        const severity = severitySlider ? levels[parseInt(severitySlider.value) - 1] : 'MODERATE';
        diseases.push({ disease_name: disease, metrics, severity_level: severity });
    });
    return diseases;
}

// ─── Save ────────────────────────────────────
const saveBtn = document.getElementById('saveBtn');
if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
        saveBtn.innerHTML = '<span class="animate-pulse">Saving...</span>';
        saveBtn.disabled = true;

        const payload = {
            age: parseInt(document.getElementById('age').value),
            gender: document.getElementById('gender').value,
            height_cm: parseFloat(document.getElementById('height').value),
            weight_kg: parseFloat(document.getElementById('weight').value),
            activity_level: document.getElementById('activity').value,
            diseases: collectDiseases()
        };

        const res = isEditMode
            ? await API.put('/health/profile', payload)
            : await API.post('/health/profile', payload);

        if (res.ok) {
            const toast = document.getElementById('successToast');
            if (toast) toast.classList.remove('hidden');
            const u = API.getUser();
            if (u) { u.health_profile_completed = true; localStorage.setItem('user', JSON.stringify(u)); }
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
        } else {
            const msg = res.data.details ? res.data.details.join('. ') : res.data.message;
            const alertContainer = document.getElementById('alertContainer');
            if (alertContainer) alertContainer.innerHTML = `<div class="alert-box alert-error">${msg}</div>`;
            saveBtn.innerHTML = '<span>Submit & Generate Menu</span><i data-lucide="arrow-right" class="w-6 h-6"></i>';
            saveBtn.disabled = false;
            if (window.lucide) lucide.createIcons();
        }
    });
}

// ─── Sign Out ────────────────────────────────
const signOutBtn = document.getElementById('signOutBtn');
if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        API.clearAuth();
        window.location.href = 'login.html';
    });
}

// Listen for disease input changes
document.querySelectorAll('.disease-input').forEach(input => {
    input.addEventListener('input', updateRiskRing);
});
