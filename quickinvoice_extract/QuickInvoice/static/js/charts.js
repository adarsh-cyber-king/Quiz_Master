// Performance Chart for User Dashboard
function initializePerformanceChart(data) {
    const ctx = document.getElementById('performanceChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Score Percentage',
                data: data.scores,
                fill: false,
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Quiz Completion Chart for Admin Dashboard
function initializeQuizCompletionChart(data) {
    const ctx = document.getElementById('quizCompletionChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'In Progress', 'Not Started'],
            datasets: [{
                data: data,
                backgroundColor: [
                    'rgb(75, 192, 192)',
                    'rgb(255, 205, 86)',
                    'rgb(201, 203, 207)'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Subject Distribution Chart for Admin Dashboard
function initializeSubjectDistributionChart(data) {
    const ctx = document.getElementById('subjectDistributionChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Number of Quizzes',
                data: data.counts,
                backgroundColor: 'rgb(54, 162, 235)'
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Initialize charts when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check which charts need to be initialized based on the current page
    if (document.getElementById('performanceChart')) {
        fetch('/api/user/performance')
            .then(response => response.json())
            .then(data => initializePerformanceChart(data));
    }
    
    if (document.getElementById('quizCompletionChart')) {
        fetch('/api/admin/quiz-completion')
            .then(response => response.json())
            .then(data => initializeQuizCompletionChart(data));
    }
    
    if (document.getElementById('subjectDistributionChart')) {
        fetch('/api/admin/subject-distribution')
            .then(response => response.json())
            .then(data => initializeSubjectDistributionChart(data));
    }
});
