/**
 * Quiz timer functionality
 * @param {number} durationMinutes - Quiz duration in minutes
 */
function initializeQuizTimer(durationMinutes) {
    const timerElement = document.getElementById('quiz-timer');
    if (!timerElement) return;
    
    let timeLeft = durationMinutes * 60; // Convert to seconds
    
    const updateTimer = function() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        
        timerElement.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
        
        if (timeLeft <= 300) { // 5 minutes left
            timerElement.classList.add('text-danger');
            timerElement.classList.add('fw-bold');
        }
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            showTimeUpModal();
        }
        
        timeLeft--;
    };
    
    // Initialize timer
    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);
    
    // Time's up functionality
    function showTimeUpModal() {
        const modal = new bootstrap.Modal(document.getElementById('timeUpModal'));
        modal.show();
    }
    
    // Submit button when time is up
    const timeUpSubmitButton = document.getElementById('timeUpSubmit');
    if (timeUpSubmitButton) {
        timeUpSubmitButton.addEventListener('click', function() {
            document.getElementById('quizForm').submit();
        });
    }
}

/**
 * Initialize quiz form validation and submission
 */
function initializeQuizForm() {
    const quizForm = document.getElementById('quizForm');
    if (!quizForm) return;
    
    const submitButton = quizForm.querySelector('button[type="submit"]');
    const confirmSubmitButton = document.getElementById('confirmSubmit');
    
    submitButton.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Get total questions
        const totalQuestions = document.querySelectorAll('.question-card').length;
        const answeredQuestions = document.querySelectorAll('input[type="radio"]:checked').length;
        const unansweredCount = totalQuestions - answeredQuestions;
        
        const unansweredWarning = document.getElementById('unanswered-warning');
        const unansweredCountElement = document.getElementById('unanswered-count');
        
        if (unansweredCount > 0) {
            unansweredWarning.classList.remove('d-none');
            unansweredCountElement.textContent = unansweredCount;
        } else {
            unansweredWarning.classList.add('d-none');
        }
        
        // Show confirmation modal
        const modal = new bootstrap.Modal(document.getElementById('submitConfirmModal'));
        modal.show();
    });
    
    if (confirmSubmitButton) {
        confirmSubmitButton.addEventListener('click', function() {
            quizForm.submit();
        });
    }
    
    // Option label highlighting
    const optionLabels = document.querySelectorAll('.option-label');
    const optionInputs = document.querySelectorAll('.option-input');
    
    optionInputs.forEach(input => {
        input.addEventListener('change', function() {
            // Remove highlight from all options in this question group
            const questionName = this.name;
            const questionOptions = document.querySelectorAll(`input[name="${questionName}"]`);
            
            questionOptions.forEach(option => {
                const label = option.nextElementSibling;
                label.classList.remove('bg-light');
            });
            
            // Highlight selected option
            if (this.checked) {
                const label = this.nextElementSibling;
                label.classList.add('bg-light');
            }
        });
    });
}