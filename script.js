document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('questionnaire-form');
    const steps = document.querySelectorAll('.card');
    const nextBtns = document.querySelectorAll('.next-btn');
    const prevBtns = document.querySelectorAll('.prev-btn');
    const progressBar = document.getElementById('progress');
    const successMessage = document.getElementById('success-message');
    
    // GOOGLE SHEET WEB APP URL
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyIQ_Hk_5azDFUsXkuS7CmQhVKRYwjEpFL1mmN803Nz6YCP8nDCYM4CdBB25R4C2_Pu/exec';

    let currentStep = 0;

    function showStep(stepIndex) {
        steps.forEach((step, index) => {
            step.classList.toggle('active', index === stepIndex);
        });
        const progress = ((stepIndex + 1) / steps.length) * 100;
        progressBar.style.width = `${progress}%`;
    }

    nextBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (validateStep(currentStep)) {
                currentStep++;
                showStep(currentStep);
            }
        });
    });

    prevBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            currentStep--;
            showStep(currentStep);
        });
    });

    function validateStep(stepIndex) {
        const currentCard = steps[stepIndex];
        const inputs = currentCard.querySelectorAll('input[required]');
        let valid = true;

        inputs.forEach(input => {
            if (input.type === 'radio') {
                const name = input.name;
                const checked = currentCard.querySelector(`input[name="${name}"]:checked`);
                if (!checked) {
                    valid = false;
                    highlightError(currentCard.querySelector('.options-group'));
                }
            } else if (!input.value.trim()) {
                valid = false;
                input.style.borderColor = 'red';
            } else {
                input.style.borderColor = '';
            }
        });
        return valid;
    }

    function highlightError(element) {
        if (!element) return;
        element.style.border = '1px solid rgba(255, 0, 0, 0.3)';
        element.style.borderRadius = '10px';
        setTimeout(() => { element.style.border = 'none'; }, 2000);
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (validateStep(currentStep)) {
            const submitBtn = form.querySelector('button[type="submit"]');
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> යොමු කරමින්...';
            submitBtn.disabled = true;

            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            data.timestamp = new Date().toLocaleString();

            // SEND TO GOOGLE SHEETS
            fetch(WEB_APP_URL, {
                method: 'POST',
                mode: 'no-cors', // Important for Google Apps Script
                cache: 'no-cache',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })
            .then(() => {
                form.style.display = 'none';
                successMessage.style.display = 'block';
                progressBar.parentElement.style.display = 'none';
                
                const adminLink = document.createElement('a');
                adminLink.href = 'admin.html';
                adminLink.className = 'btn btn-secondary';
                adminLink.style.marginTop = '20px';
                adminLink.style.display = 'inline-block';
                adminLink.innerHTML = '<i class="fas fa-chart-line"></i> විශ්ලේෂණය බලන්න (View Analysis)';
                successMessage.appendChild(adminLink);

                localStorage.removeItem('questionnaire_draft');
            })
            .catch(error => {
                console.error('Error:', error);
                alert('යොමු කිරීමේදී දෝෂයක් ඇති විය. නැවත උත්සාහ කරන්න.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'අවසන් කරන්න <i class="fas fa-check"></i>';
            });
        }
    });

    form.addEventListener('input', () => {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        localStorage.setItem('questionnaire_draft', JSON.stringify(data));
    });

    const draft = localStorage.getItem('questionnaire_draft');
    if (draft) {
        const data = JSON.parse(draft);
        Object.keys(data).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) {
                if (input.type === 'radio') {
                    const radio = form.querySelector(`[name="${key}"][value="${data[key]}"]`);
                    if (radio) radio.checked = true;
                } else {
                    input.value = data[key];
                }
            }
        });
    }
});
