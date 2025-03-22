function initializeQuizTimer(duration) {
    const durationParts = duration.split(':');
    let totalSeconds = parseInt(durationParts[0]) * 3600 + parseInt(durationParts[1]) * 60;
    const timerElement = document.getElementById('timer');
    
    const timerInterval = setInterval(() => {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        timerElement.textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        if (totalSeconds <= 0) {
            clearInterval(timerInterval);
            document.getElementById('quizForm').submit();
        }
        
        totalSeconds--;
    }, 1000);
}

// Form validation
document.getElementById('quizForm').addEventListener('submit', function(event) {
    const questions = document.querySelectorAll('.card');
    let allAnswered = true;
    
    questions.forEach(question => {
        const options = question.querySelectorAll('input[type="radio"]');
        const answered = Array.from(options).some(option => option.checked);
        
        if (!answered) {
            allAnswered = false;
            question.classList.add('border-danger');
        } else {
            question.classList.remove('border-danger');
        }
    });
    
    if (!allAnswered) {
        event.preventDefault();
        alert('Please answer all questions before submitting.');
    }
});
