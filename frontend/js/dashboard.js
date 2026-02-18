/**
 * Dashboard Logic
 * Extracted from dashboard.html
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

// Meal time detection
const hour = new Date().getHours();
let mealSlot = 'Lunch';
if (hour >= 6 && hour < 11) mealSlot = 'Breakfast';
else if (hour >= 11 && hour < 15) mealSlot = 'Lunch';
else if (hour >= 15 && hour < 18) mealSlot = 'Snacks';
else mealSlot = 'Dinner';
const mealSlotEl = document.getElementById('mealSlot');
if (mealSlotEl) mealSlotEl.textContent = mealSlot;

// Clock
function updateClock() {
    const timeEl = document.getElementById('currentTime');
    if (timeEl) timeEl.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
updateClock(); setInterval(updateClock, 60000);

// Health alert
if (!user?.health_profile_completed) {
    const alert = document.getElementById('healthAlert');
    if (alert) alert.classList.remove('hidden');
}

// Category emojis
const emojis = { BREAKFAST: '🥞', LUNCH: '🍛', SNACKS: '🍿', DINNER: '🍝', BEVERAGES: '🥤' };

// Load foods
async function loadFoods(filter = 'all') {
    let category = '';
    if (mealSlot === 'Breakfast') category = 'BREAKFAST';
    else if (mealSlot === 'Lunch') category = 'LUNCH';
    else if (mealSlot === 'Snacks') category = 'SNACKS';
    else category = 'DINNER';

    let url = '/foods?available=true';
    if (filter === 'all') url += `&category=${category}`;
    const res = await API.get(url);
    if (!res.ok) return;

    let foods = res.data.foods;

    // Client-side filtering
    if (filter === 'low-carb') foods = foods.filter(f => f.carbs_g < 30);
    if (filter === 'high-protein') foods = foods.filter(f => f.protein_g > 15);
    if (filter === 'low-sugar') foods = foods.filter(f => f.sugar_g < 5);

    const grid = document.getElementById('foodGrid');
    if (!grid) return;

    if (foods.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center py-20"><div class="text-6xl mb-4">🍽️</div><h3 class="text-xl font-bold text-white mb-2">No items found</h3><p class="text-slate-400">Try a different filter or check back later.</p></div>`;
        return;
    }

    grid.innerHTML = foods.map((f, i) => {
        const safetyScore = Math.max(60, Math.min(98, 95 - (f.sugar_g || 0) * 2 + (f.protein_g || 0)));
        const scoreColor = safetyScore > 85 ? 'text-brand-green' : safetyScore > 70 ? 'text-yellow-400' : 'text-red-400';
        return `
        <div class="glass-card rounded-2xl overflow-hidden transition-all hover:scale-[1.02] group border border-white/5" style="animation: fadeUp 0.3s ease ${i * 0.05}s both">
            <div class="h-48 bg-gradient-to-br from-brand-blue/10 to-brand-teal/10 flex items-center justify-center relative">
                ${f.image_url ? `<img src="${f.image_url}" class="w-full h-full object-cover">` : `<span class="text-6xl">${emojis[f.category] || '🍽️'}</span>`}
                <div class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-navy-900/80 backdrop-blur-sm border border-white/10 ${scoreColor}">
                    ${safetyScore}% Safe
                </div>
            </div>
            <div class="p-5">
                <h3 class="font-bold text-white text-lg mb-1 food-title">${f.name}</h3>
                <div class="flex items-center justify-between mb-4">
                    <span class="text-brand-blue font-bold text-xl">₹${f.price}</span>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${f.category}</span>
                </div>
                <div class="grid grid-cols-4 gap-2 p-3 rounded-xl bg-white/5 border border-white/5 mb-4">
                    <div class="text-center"><div class="text-xs font-bold text-white">${f.calories}</div><div class="text-[9px] text-slate-500 uppercase">cal</div></div>
                    <div class="text-center"><div class="text-xs font-bold text-white">${f.protein_g}g</div><div class="text-[9px] text-slate-500 uppercase">prot</div></div>
                    <div class="text-center"><div class="text-xs font-bold text-white">${f.carbs_g}g</div><div class="text-[9px] text-slate-500 uppercase">carb</div></div>
                    <div class="text-center"><div class="text-xs font-bold text-white">${f.fat_g}g</div><div class="text-[9px] text-slate-500 uppercase">fat</div></div>
                </div>
                <button class="w-full bg-gradient-to-r from-brand-blue to-brand-teal text-white py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-[0.98] min-h-[44px]">
                    Add to Cart 🛒
                </button>
            </div>
        </div>`;
    }).join('');
}

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => {
            b.classList.remove('bg-gradient-to-r', 'from-brand-blue', 'to-brand-teal', 'shadow-lg', 'shadow-brand-blue/20');
            b.classList.add('glass-panel');
        });
        btn.classList.remove('glass-panel');
        btn.classList.add('bg-gradient-to-r', 'from-brand-blue', 'to-brand-teal', 'shadow-lg', 'shadow-brand-blue/20');
        loadFoods(btn.dataset.filter);
    });
});

// Sign Out
const signOutBtn = document.getElementById('signOutBtn');
if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
        e.preventDefault(); API.clearAuth(); window.location.href = 'login.html';
    });
}

loadFoods();
