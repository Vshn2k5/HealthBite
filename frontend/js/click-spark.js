/**
 * ClickSpark.js
 * Creates spark effects on mouse clicks
 * Adapted from @react-bits/ClickSpark for Vanilla JS
 */

(function () {
    'use strict';

    const CONFIG = {
        sparkColor: '#fff',
        sparkSize: 10,
        sparkRadius: 15,
        sparkCount: 8,
        duration: 400
    };

    function createSpark(x, y, angle) {
        const spark = document.createElement('div');
        spark.className = 'click-spark';

        const endX = Math.cos(angle) * CONFIG.sparkRadius;
        const endY = Math.sin(angle) * CONFIG.sparkRadius;

        Object.assign(spark.style, {
            position: 'fixed',
            left: x + 'px',
            top: y + 'px',
            width: CONFIG.sparkSize + 'px',
            height: CONFIG.sparkSize + 'px',
            backgroundColor: CONFIG.sparkColor,
            borderRadius: '50%',
            pointerEvents: 'none',
            zIndex: '9999',
            boxShadow: `0 0 6px 2px ${CONFIG.sparkColor}`,
            transform: 'translate(-50%, -50%) scale(1)',
            opacity: '1',
            transition: `all ${CONFIG.duration}ms ease-out`
        });

        document.body.appendChild(spark);

        // Trigger animation
        requestAnimationFrame(() => {
            spark.style.transform = `translate(calc(-50% + ${endX}px), calc(-50% + ${endY}px)) scale(0)`;
            spark.style.opacity = '0';
        });

        // Remove after animation
        setTimeout(() => {
            if (spark.parentNode) {
                spark.parentNode.removeChild(spark);
            }
        }, CONFIG.duration);
    }

    function createSparkBurst(x, y) {
        const angleStep = (2 * Math.PI) / CONFIG.sparkCount;

        for (let i = 0; i < CONFIG.sparkCount; i++) {
            const angle = i * angleStep;
            createSpark(x, y, angle);
        }

        // Create center glow
        const centerGlow = document.createElement('div');
        Object.assign(centerGlow.style, {
            position: 'fixed',
            left: x + 'px',
            top: y + 'px',
            width: (CONFIG.sparkSize * 2) + 'px',
            height: (CONFIG.sparkSize * 2) + 'px',
            backgroundColor: 'transparent',
            border: `2px solid ${CONFIG.sparkColor}`,
            borderRadius: '50%',
            pointerEvents: 'none',
            zIndex: '9998',
            transform: 'translate(-50%, -50%) scale(0.5)',
            opacity: '1',
            transition: `all ${CONFIG.duration * 0.8}ms ease-out`
        });

        document.body.appendChild(centerGlow);

        requestAnimationFrame(() => {
            centerGlow.style.transform = 'translate(-50%, -50%) scale(2)';
            centerGlow.style.opacity = '0';
        });

        setTimeout(() => {
            if (centerGlow.parentNode) {
                centerGlow.parentNode.removeChild(centerGlow);
            }
        }, CONFIG.duration);
    }

    function handleClick(e) {
        createSparkBurst(e.clientX, e.clientY);
    }

    // Initialize
    document.addEventListener('click', handleClick);
    document.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
            createSparkBurst(e.touches[0].clientX, e.touches[0].clientY);
        }
    });

})();
