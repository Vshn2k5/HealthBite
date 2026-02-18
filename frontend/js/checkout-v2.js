/**
 * Module 4: Order & Secure Payment System
 * HealthBite AI - Frontend Logic
 */

// Global State
let currentStep = 1;
let cartData = { items: [], subtotal: 0, nutrition: { calories: 0, sugar: 0, sodium: 0, protein: 0 } };
let selectedSlot = null;
let paymentMethod = 'upi';

// API Configuration
const API = {
    cart: '/api/cart',
    checkout: '/api/checkout',
    payment: '/api/payment',
    slots: '/api/delivery-slots'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initCheckout();
});

async function initCheckout() {
    await fetchCart();
    renderSlots();
    updateUI();
}

// Fetch Cart from Backend
async function fetchCart() {
    try {
        const res = await fetch(API.cart);
        const data = await res.json();
        cartData.items = data.items || [];
        calculateTotals();
        renderCart();
    } catch (e) {
        console.error("Cart retrieval failed", e);
    }
}

function calculateTotals() {
    cartData.subtotal = cartData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartData.nutrition = cartData.items.reduce((acc, item) => {
        acc.calories += (item.calories || 0) * item.quantity;
        acc.sugar += (item.sugar || 0) * item.quantity;
        acc.sodium += (item.sodium || 0) * item.quantity;
        acc.protein += (item.protein || 0) * item.quantity;
        return acc;
    }, { calories: 0, sugar: 0, sodium: 0, protein: 0 });
}

// Render UI Components
function renderCart() {
    const list = document.getElementById('cart-items-list');
    const count = document.getElementById('cart-item-count');
    const subtotalText = document.getElementById('cart-subtotal');

    if (!list) return;

    if (cartData.items.length === 0) {
        list.innerHTML = `<div class="p-12 text-center text-slate-500">
            <i data-lucide="shopping-cart" class="w-12 h-12 mx-auto mb-4 opacity-20"></i>
            <p>Your cart is empty</p>
        </div>`;
    } else {
        list.innerHTML = cartData.items.map(item => `
            <div class="cart-item ${item.riskLevel === 'high' ? 'danger-pulse' : ''}">
                <img src="${item.image}" class="item-img" alt="${item.name}">
                <div class="item-details">
                    <div class="flex justify-between items-start">
                        <h3 class="item-name">${item.name}</h3>
                        <span class="font-bold">₹${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                    <div class="item-meta">
                        <span class="badge ${item.riskLevel === 'high' ? 'danger' : 'safe'}">
                            ${item.riskLevel === 'high' ? 'High Risk' : 'Healthy Choice'}
                        </span>
                        <span class="text-[10px] text-slate-500">${item.calories} kcal</span>
                    </div>
                    <div class="quantity-picker">
                        <button onclick="updateQty(${item.id}, -1)" class="qty-btn"><i data-lucide="minus"></i></button>
                        <span class="text-sm font-bold">${item.quantity}</span>
                        <button onclick="updateQty(${item.id}, 1)" class="qty-btn"><i data-lucide="plus"></i></button>
                        <button onclick="removeItem(${item.id})" class="ml-auto text-red-400 opacity-50 hover:opacity-100 transition"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    count.textContent = `${cartData.items.length} Item${cartData.items.length !== 1 ? 's' : ''}`;
    subtotalText.textContent = `₹${cartData.subtotal.toFixed(2)}`;

    updateNutritionPanel();
    lucide.createIcons();
}

function updateNutritionPanel() {
    const limits = { calories: 2200, sugar: 50, sodium: 2300 };

    // Values
    document.getElementById('p-calories').textContent = `${cartData.nutrition.calories} / ${limits.calories} kcal`;
    document.getElementById('p-sugar').textContent = `${cartData.nutrition.sugar} / ${limits.sugar}g`;
    document.getElementById('p-sodium').textContent = `${cartData.nutrition.sodium} / ${limits.sodium}mg`;

    // Bars
    updateBar('bar-calories', cartData.nutrition.calories, limits.calories);
    updateBar('bar-sugar', cartData.nutrition.sugar, limits.sugar);
    updateBar('bar-sodium', cartData.nutrition.sodium, limits.sodium);

    // AI Reasoning
    const reasoning = document.getElementById('ai-reasoning');
    if (cartData.items.some(i => i.riskLevel === 'high')) {
        reasoning.innerHTML = `<span class="text-red-400"><strong>ALERT:</strong> Your current selection contains items high in sodium.</span> Our model predicts a 15% increase in BP risk if consumed regularly with your profile.`;
        document.getElementById('risk-score-display').className = 'risk-summary high mb-6';
        document.getElementById('risk-score-display').querySelector('span').textContent = 'High Health Risk';
    } else {
        reasoning.textContent = `Balanced meal detected. High protein concentration is optimal for your metabolic recovery. Glycemic response projected to be stable.`;
        document.getElementById('risk-score-display').className = 'risk-summary low mb-6';
        document.getElementById('risk-score-display').querySelector('span').textContent = 'Low Health Risk';
    }
}

function updateBar(id, val, limit) {
    const el = document.getElementById(id);
    const pct = Math.min((val / limit) * 100, 100);
    el.style.width = `${pct}%`;
    el.className = `bar-fill ${pct > 90 ? 'critical' : (pct > 70 ? 'warning' : 'normal')}`;
}

// Interactivity
function updateQty(id, delta) {
    const item = cartData.items.find(i => i.id === id);
    if (item) {
        item.quantity = Math.max(1, item.quantity + delta);
        calculateTotals();
        renderCart();
    }
}

function removeItem(id) {
    cartData.items = cartData.items.filter(i => i.id !== id);
    calculateTotals();
    renderCart();
}

function goToStep(step) {
    if (step === 2 && cartData.items.length === 0) {
        alert("Please add items to your cart first.");
        return;
    }

    currentStep = step;

    // Hide all views
    document.querySelectorAll('.step-view').forEach(v => v.classList.add('hidden'));
    // Show target view
    document.getElementById(`view-step-${step}`).classList.remove('hidden');

    // Update Stepper
    for (let i = 1; i <= 4; i++) {
        const item = document.getElementById(`step-${i}`);
        const conn = document.getElementById(`conn-${i - 1}`);

        item.classList.remove('active', 'completed');
        if (conn) conn.classList.remove('completed');

        if (i < step) {
            item.classList.add('completed');
            if (conn) conn.classList.add('completed');
        } else if (i === step) {
            item.classList.add('active');
        }
    }
}

// Slots
function renderSlots() {
    const grid = document.getElementById('slots-grid');
    const slots = [
        { id: 1, time: '12:30 PM', load: 'Light', eta: '15m', type: 'Fastest' },
        { id: 2, time: '12:45 PM', load: 'Moderate', eta: '25m', type: 'Recommended' },
        { id: 3, time: '01:00 PM', load: 'Heavy', eta: '40m', type: 'Busy' }
    ];

    grid.innerHTML = slots.map(s => `
        <button onclick="selectSlot(${s.id}, this)" class="slot-btn p-4 rounded-xl border border-white/5 bg-white/[0.02] text-left hover:border-brand-blue/30 transition">
            <span class="block text-xs font-bold text-brand-blue uppercase mb-1">${s.type}</span>
            <span class="block text-lg font-bold">${s.time}</span>
            <span class="block text-[10px] opacity-40 mt-1">Prep Time: ${s.eta} | Load: ${s.load}</span>
        </button>
    `).join('');
}

function selectSlot(id, el) {
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('border-brand-blue', 'bg-brand-blue/5'));
    el.classList.add('border-brand-blue', 'bg-brand-blue/5');
    selectedSlot = id;
}

// Payment
function setPaymentMethod(method) {
    paymentMethod = method;
    document.querySelectorAll('.payment-method-btn').forEach(b => b.classList.remove('active', 'border-brand-blue'));
    event.currentTarget.classList.add('active', 'border-brand-blue');

    document.getElementById('form-card').classList.add('hidden');
    document.getElementById('form-upi').classList.add('hidden');

    if (method === 'card') document.getElementById('form-card').classList.remove('hidden');
    if (method === 'upi') document.getElementById('form-upi').classList.remove('hidden');
}

async function processFinalPayment() {
    const btn = document.getElementById('pay-button');
    btn.innerHTML = `<span class="flex items-center gap-2"><svg class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Processing...</span>`;
    btn.disabled = true;

    try {
        // Fake delay for security theater + real processing
        await new Promise(r => setTimeout(r, 2500));

        const res = await fetch(API.payment, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cartData.items,
                total: cartData.subtotal * 1.05, // Tax
                payment_method: paymentMethod,
                delivery_slot: selectedSlot
            })
        });

        const result = await res.json();

        if (result.status === 'success') {
            showSuccess(result);
        } else {
            alert("Payment failed: " + result.message);
            btn.innerHTML = `Pay Securely <i data-lucide="shield-check" class="ml-2 w-5 h-5"></i>`;
            btn.disabled = false;
        }
    } catch (e) {
        console.error("Payment failed", e);
    }
}

function showSuccess(data) {
    goToStep(4);
    document.getElementById('success-oid').textContent = data.order_id;
    document.getElementById('success-modal').classList.add('active');

    // Toast
    const toast = document.getElementById('toast');
    toast.classList.add('opacity-100', 'translate-y-[-20px]');
    setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-[-20px]');
    }, 4000);
}
