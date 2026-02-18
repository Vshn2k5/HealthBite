/**
 * HealthBite - AI Chatbot Logic
 * Handles UI interactions and API communication.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Core Elements
    const widget = document.getElementById('health-chatbot-widget');
    const fab = document.getElementById('chatbot-toggle');
    const windowEl = document.getElementById('chatbot-window');
    const closeBtn = document.getElementById('chatbot-close');
    const inputFn = document.getElementById('chatbot-input');
    const sendBtn = document.getElementById('chatbot-send');
    const messagesContainer = document.getElementById('chatbot-messages');
    const typingIndicator = document.getElementById('chatbot-typing');

    // New Design Elements
    const statusText = document.getElementById('bot-status-text');
    const avatar = document.querySelector('.bot-avatar');
    const voiceBtn = document.getElementById('chatbot-voice');

    // State
    let isOpen = false;
    let isTyping = false;
    const userId = 'USER-DEMO';

    // Toggle Chat Window
    function toggleChat() {
        isOpen = !isOpen;
        if (isOpen) {
            windowEl.classList.add('active');
            inputFn.focus();
        } else {
            windowEl.classList.remove('active');
        }
    }

    fab.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);

    // Set Status Helper
    function setStatus(status) {
        if (status === 'analyzing') {
            statusText.textContent = "Analyzing...";
            statusText.style.color = "var(--stitch-warning)";
            avatar.classList.add('analyzing');
        } else {
            statusText.textContent = "Online & Ready";
            statusText.style.color = "var(--stitch-success)";
            avatar.classList.remove('analyzing');
        }
    }

    // Send Message Logic
    async function sendMessage(text) {
        if (!text.trim()) return;

        // Add User Message
        addMessage('user', text);
        inputFn.value = '';

        // Show Typing & Status
        showTyping(true);
        setStatus('analyzing');

        try {
            // Call API
            const response = await fetch('/api/chat/message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    user_id: userId,
                    message: text,
                    context: {
                        page: window.location.pathname,
                        url: window.location.href,
                        title: document.title
                    }
                })
            });

            const data = await response.json();

            showTyping(false);
            setStatus('online');

            if (data.status === 'success') {
                const botResponse = data.response;
                addMessage('bot', botResponse.text, botResponse);
            } else {
                addMessage('bot', "Sorry, I'm having trouble connecting to the health server.");
            }

        } catch (error) {
            console.error('Chat Error:', error);
            showTyping(false);
            setStatus('online');
            addMessage('bot', "Network error. Please try again.");
        }
    }

    // Voice Input Stub
    voiceBtn.addEventListener('click', () => {
        voiceBtn.classList.toggle('listening');
        if (voiceBtn.classList.contains('listening')) {
            // Simulate listening
            inputFn.placeholder = "Listening...";
            setTimeout(() => {
                voiceBtn.classList.remove('listening');
                inputFn.placeholder = "Ask about food, health, orders...";
                inputFn.value = "Is this menu safe in diabetes?"; // Mock result
                inputFn.focus();
            }, 2000);
        } else {
            inputFn.placeholder = "Ask about food, health, orders...";
        }
    });

    // Add Message to UI
    function addMessage(role, text, extraData = null) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${role}`;

        // Convert Markdown-style bolding to HTML
        let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        msgDiv.innerHTML = formattedText;

        // Render Cards if present
        if (extraData && extraData.type === 'card' && extraData.card_data) {
            const card = extraData.card_data;
            const cardHtml = `
                <div class="message-card">
                    <div style="font-weight:bold; color:var(--stitch-primary); margin-bottom:4px; display:flex; justify-content:space-between">
                        ${card.name}
                        <span style="font-size:10px; background:rgba(59,130,246,0.2); padding:2px 6px; border-radius:4px">${card.match_score} Match</span>
                    </div>
                    <div style="font-size:12px; opacity:0.8; line-height:1.4">${card.reason}</div>
                </div>
            `;
            msgDiv.insertAdjacentHTML('beforeend', cardHtml);
        }

        // Render Analysis if present
        if (extraData && extraData.type === 'analysis' && extraData.analysis) {
            const analysis = extraData.analysis;
            const badgeClass = analysis.risk_level === 'high' ? 'high' : 'safe';

            // Risk Ring color logic
            let riskColor = '#10b981';
            if (analysis.risk_level === 'high') riskColor = '#ef4444';

            const analysisHtml = `
                <div class="message-card">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px">
                        <span class="analysis-badge ${badgeClass}" style="flex:1">RISK: ${analysis.risk_level.toUpperCase()}</span>
                    </div>
                    
                    <div style="font-size:12px; margin-top:4px; display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-bottom:8px">
                        <div style="background:rgba(255,255,255,0.05); padding:6px; border-radius:6px">
                            <div style="font-size:9px; opacity:0.6; text-transform:uppercase">Nutrient Impact</div>
                            <div style="font-weight:bold">${analysis.nutrients.sugar === 'High' ? '⚠️ High Sugar' : '✅ Low Sugar'}</div>
                        </div>
                         <div style="background:rgba(255,255,255,0.05); padding:6px; border-radius:6px">
                            <div style="font-size:9px; opacity:0.6; text-transform:uppercase">Recommendation</div>
                            <div style="font-weight:bold">${analysis.recommendation}</div>
                        </div>
                    </div>
                </div>
             `;
            msgDiv.insertAdjacentHTML('beforeend', analysisHtml);
        }

        // Render Chips
        if (extraData && extraData.chips && extraData.chips.length > 0) {
            const chipsDiv = document.createElement('div');
            chipsDiv.className = 'chat-chips';

            extraData.chips.forEach(chipText => {
                const chip = document.createElement('span');
                chip.className = 'chat-chip';
                chip.textContent = chipText;
                chip.onclick = () => sendMessage(chipText);
                chipsDiv.appendChild(chip);
            });

            msgDiv.appendChild(chipsDiv);
        }

        messagesContainer.insertBefore(msgDiv, typingIndicator);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // Typing Indicator
    function showTyping(show) {
        isTyping = show;
        typingIndicator.style.display = show ? 'flex' : 'none';

        // Auto-scroll to bottom
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 50);
    }

    // Event Listeners for Input
    sendBtn.addEventListener('click', () => sendMessage(inputFn.value));
    inputFn.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage(inputFn.value);
    });

    // Expose specific function to window for chips to call
    window.sendChatMessage = (text) => {
        if (!isOpen) toggleChat();
        sendMessage(text);
    };
});
