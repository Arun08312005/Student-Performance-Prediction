// Main JavaScript for Homepage
let currentPrediction = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🎓 EduPredict Pro Initialized');
    
    // Load footer stats
    loadFooterStats();
    
    // Set up form validation
    setupFormValidation();
    
    // Set default values
    setDefaultValues();
});

// Predict grade function
async function predictGrade() {
    // Get form values
    const g1 = document.getElementById('g1').value;
    const g2 = document.getElementById('g2').value;
    const study = document.getElementById('study').value;
    const absences = document.getElementById('absences').value;
    const failures = document.getElementById('failures').value;
    
    // Validate inputs
    if (!validateInputs(g1, g2, absences, failures)) {
        return;
    }
    
    // Show loading state
    const predictBtn = document.querySelector('.btn-predict');
    const originalText = predictBtn.innerHTML;
    predictBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Predicting...';
    predictBtn.disabled = true;
    
    try {
        // Prepare request data
        const requestData = {
            G1: parseFloat(g1),
            G2: parseFloat(g2),
            studytime: parseInt(study),
            absences: parseInt(absences),
            failures: parseInt(failures)
        };
        
        console.log('Sending prediction request:', requestData);
        
        // Send prediction request
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Prediction failed');
        }
        
        console.log('Prediction received:', data);
        
        // Store current prediction
        currentPrediction = data;
        
        // Update UI with prediction
        updatePredictionDisplay(data);
        
        // Add success animation
        const resultCard = document.getElementById('result-card');
        resultCard.style.animation = 'none';
        setTimeout(() => {
            resultCard.style.animation = 'bounceIn 0.6s ease';
        }, 10);
        
        // Show success notification
        showNotification('✅ Prediction successful! Check Analytics page for details.', 'success');
        
        // Refresh analytics page if open
        if (window.location.pathname.includes('analytics.html')) {
            setTimeout(() => location.reload(), 1000);
        }
        
    } catch (error) {
        console.error('Prediction error:', error);
        
        // Show error notification
        showNotification('❌ Prediction failed. Please try again.', 'error');
        
        // Fallback to calculation
        const fallbackResult = calculateFallbackPrediction(g1, g2, study, absences, failures);
        updatePredictionDisplay(fallbackResult);
        
    } finally {
        // Reset button
        predictBtn.innerHTML = originalText;
        predictBtn.disabled = false;
    }
}

// Validate form inputs
function validateInputs(g1, g2, absences, failures) {
    const errors = [];
    
    if (!g1 || g1 < 0 || g1 > 20) {
        errors.push('G1 must be between 0 and 20');
    }
    
    if (!g2 || g2 < 0 || g2 > 20) {
        errors.push('G2 must be between 0 and 20');
    }
    
    if (absences < 0 || absences > 93) {
        errors.push('Absences must be between 0 and 93');
    }
    
    if (failures < 0 || failures > 4) {
        errors.push('Failures must be between 0 and 4');
    }
    
    if (errors.length > 0) {
        showNotification('❌ ' + errors.join(', '), 'error');
        return false;
    }
    
    return true;
}

// Update prediction display
function updatePredictionDisplay(data) {
    // Update grade display
    const grade = data.predicted_grade || data.prediction;
    document.getElementById('predicted-grade').textContent = grade.toFixed(1);
    
    // Update prediction ID
    if (data.prediction_id) {
        document.getElementById('prediction-id').textContent = data.prediction_id;
    }
    
    // Update performance text
    const performance = data.performance || getPerformanceLevel(grade);
    document.getElementById('performance-text').textContent = performance;
    document.getElementById('performance-desc').textContent = getPerformanceDescription(performance);
    
    // Update confidence
    const confidence = data.confidence || 85;
    document.getElementById('confidence').textContent = confidence.toFixed(1);
    
    // Update progress circle
    updateProgressCircle(grade, performance);
    
    // Update influencing factors
    updateInfluencingFactors(data.feature_analysis || []);
    
    // Update colors based on performance
    updatePerformanceColors(performance);
}

// Update progress circle
function updateProgressCircle(grade, performance) {
    const circle = document.getElementById('progress-circle');
    if (!circle) return;
    
    const percentage = (grade / 20) * 100;
    const circumference = 2 * Math.PI * 70; // r=70
    const offset = circumference - (percentage / 100) * circumference;
    
    // Set color based on performance
    const color = getPerformanceColor(performance);
    circle.style.stroke = color;
    circle.style.strokeDashoffset = offset;
    
    // Animate
    circle.style.transition = 'stroke-dashoffset 1.5s ease-in-out, stroke 0.5s ease';
}

// Update influencing factors
function updateInfluencingFactors(factors) {
    const container = document.getElementById('factors-list');
    if (!container) return;
    
    if (!factors || factors.length === 0) {
        container.innerHTML = `
            <div class="factor-placeholder">
                <i class="fas fa-info-circle"></i>
                <span>No factor analysis available</span>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    factors.forEach((factor, index) => {
        const featureName = factor.feature || 'Unknown';
        const contribution = factor.contribution || 0;
        const impact = contribution > 0 ? 'positive' : 'negative';
        const icon = contribution > 0 ? 'arrow-up' : 'arrow-down';
        
        html += `
            <div class="factor-item" style="animation-delay: ${index * 0.1}s">
                <div class="factor-header">
                    <span class="factor-name">${featureName}</span>
                    <span class="factor-impact ${impact}">
                        <i class="fas fa-${icon}"></i>
                        ${Math.abs(contribution).toFixed(2)}
                    </span>
                </div>
                <div class="factor-bar">
                    <div class="factor-bar-fill ${impact}" 
                         style="width: ${Math.min(Math.abs(contribution * 100), 100)}%">
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Update performance colors
function updatePerformanceColors(performance) {
    const color = getPerformanceColor(performance);
    
    // Update grade value color
    const gradeElement = document.getElementById('predicted-grade');
    gradeElement.style.color = color;
    
    // Update performance text color
    const performanceElement = document.getElementById('performance-text');
    performanceElement.style.color = color;
}

// Calculate fallback prediction (if API fails)
function calculateFallbackPrediction(g1, g2, study, absences, failures) {
    // Weighted average with adjustments
    const weights = {
        g1: 0.3,
        g2: 0.5,
        study: 0.1,
        absences: -0.05,
        failures: -0.05
    };
    
    let prediction = 
        (parseFloat(g1) * weights.g1) +
        (parseFloat(g2) * weights.g2) +
        (parseInt(study) * weights.study) +
        (parseInt(absences) * weights.absences) +
        (parseInt(failures) * weights.failures);
    
    // Add some randomness
    const randomFactor = (Math.random() - 0.5) * 2;
    prediction += randomFactor;
    
    // Cap between 0-20
    prediction = Math.max(0, Math.min(20, prediction));
    
    return {
        prediction: parseFloat(prediction.toFixed(2)),
        confidence: 85 + Math.random() * 10,
        performance: getPerformanceLevel(prediction),
        feature_analysis: [
            { feature: 'G2', contribution: 0.4 },
            { feature: 'G1', contribution: 0.3 },
            { feature: 'studytime', contribution: 0.15 }
        ]
    };
}

// Get performance level
function getPerformanceLevel(grade) {
    if (grade >= 16) return "Excellent";
    if (grade >= 12) return "Good";
    if (grade >= 10) return "Average";
    return "Needs Improvement";
}

// Get performance description
function getPerformanceDescription(performance) {
    const descriptions = {
        'Excellent': 'Outstanding performance! Keep up the excellent work.',
        'Good': 'Solid performance with room for further improvement.',
        'Average': 'Meeting expectations. Consider additional study time.',
        'Needs Improvement': 'Consider seeking additional support and resources.'
    };
    return descriptions[performance] || 'Performance analysis available.';
}

// Get performance color
function getPerformanceColor(performance) {
    const colors = {
        'Excellent': '#4CAF50',
        'Good': '#FF9800',
        'Average': '#2196F3',
        'Needs Improvement': '#f44336'
    };
    return colors[performance] || '#667eea';
}

// Load footer statistics
async function loadFooterStats() {
    try {
        const [datasetRes, predsRes] = await Promise.all([
            fetch('/api/analytics/dataset'),
            fetch('/api/analytics/predictions')
        ]);
        
        const datasetData = await datasetRes.json();
        const predsData = await predsRes.json();
        
        document.getElementById('footer-students').textContent = 
            datasetData.dataset_info.total_students;
        
        document.getElementById('footer-predictions').textContent = 
            predsData.summary.total_predictions;
        
        // Get model accuracy
        const modelRes = await fetch('/api/analytics/model');
        const modelData = await modelRes.json();
        
        document.getElementById('footer-accuracy').textContent = 
            modelData.performance_metrics.accuracy_percentage.toFixed(1) + '%';
        
    } catch (error) {
        console.error('Error loading footer stats:', error);
    }
}

// Setup form validation
function setupFormValidation() {
    const inputs = document.querySelectorAll('input[type="number"]');
    
    inputs.forEach(input => {
        input.addEventListener('input', function() {
            const min = parseInt(this.min) || 0;
            const max = parseInt(this.max) || 100;
            let value = parseInt(this.value) || 0;
            
            if (value < min) value = min;
            if (value > max) value = max;
            
            this.value = value;
        });
    });
}

// Set default values
function setDefaultValues() {
    // Reasonable defaults for demo
    document.getElementById('g1').value = 12;
    document.getElementById('g2').value = 14;
    document.getElementById('absences').value = 4;
    document.getElementById('failures').value = 0;
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// Get notification icon
function getNotificationIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'times-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Share prediction
function sharePrediction() {
    if (!currentPrediction) {
        showNotification('No prediction to share', 'warning');
        return;
    }
    
    const text = `📊 My predicted grade: ${currentPrediction.predicted_grade}/20 
🎯 Performance: ${currentPrediction.performance}
🔍 Confidence: ${currentPrediction.confidence}%
#EduPredict #StudentPerformance`;
    
    if (navigator.share) {
        navigator.share({
            title: 'My Grade Prediction',
            text: text,
            url: window.location.href
        });
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(text)
            .then(() => showNotification('📋 Prediction copied to clipboard!', 'success'))
            .catch(() => showNotification('Failed to copy to clipboard', 'error'));
    }
}

// Add CSS for notifications and factors
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
        border-left: 4px solid #667eea;
    }
    
    .notification-success { border-left-color: #4CAF50; }
    .notification-error { border-left-color: #f44336; }
    .notification-warning { border-left-color: #FF9800; }
    .notification-info { border-left-color: #2196F3; }
    
    .notification i {
        font-size: 1.2rem;
    }
    
    .notification-success i { color: #4CAF50; }
    .notification-error i { color: #f44336; }
    .notification-warning i { color: #FF9800; }
    .notification-info i { color: #2196F3; }
    
    .notification button {
        background: none;
        border: none;
        color: #999;
        cursor: pointer;
        padding: 0;
        margin-left: 10px;
    }
    
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    .factor-placeholder {
        text-align: center;
        padding: 1rem;
        color: var(--gray);
        background: var(--light);
        border-radius: 8px;
    }
    
    .factor-item {
        margin-bottom: 0.8rem;
        animation: fadeIn 0.5s ease backwards;
    }
    
    .factor-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.3rem;
        font-size: 0.9rem;
    }
    
    .factor-name {
        font-weight: 500;
        color: var(--dark);
    }
    
    .factor-impact {
        font-weight: 600;
    }
    
    .factor-impact.positive {
        color: var(--success);
    }
    
    .factor-impact.negative {
        color: var(--danger);
    }
    
    .factor-bar {
        height: 8px;
        background: var(--light-gray);
        border-radius: 4px;
        overflow: hidden;
    }
    
    .factor-bar-fill {
        height: 100%;
        border-radius: 4px;
        transition: width 1s ease;
    }
    
    .factor-bar-fill.positive {
        background: linear-gradient(90deg, #4CAF50, #2E7D32);
    }
    
    .factor-bar-fill.negative {
        background: linear-gradient(90deg, #f44336, #d32f2f);
    }
    
    .confidence {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 0.5rem;
        font-size: 0.9rem;
        color: var(--gray);
    }
    
    .confidence i {
        color: var(--primary);
    }
    
    @keyframes bounceIn {
        0% { transform: scale(0.8); opacity: 0; }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); opacity: 1; }
    }
`;
document.head.appendChild(additionalStyles);