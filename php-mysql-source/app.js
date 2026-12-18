// app.js - Client-side validation for login and placement feedback form
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('studentLoginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      if (!email || !password) {
        e.preventDefault();
        alert('Please enter both your email address and password.');
      }
    });
  }

  const feedbackForm = document.getElementById('feedbackForm');
  if (feedbackForm) {
    feedbackForm.addEventListener('submit', (e) => {
      const name = document.getElementById('student_name').value.trim();
      if (name.length < 2) {
        e.preventDefault();
        alert('Please enter your student name.');
        return;
      }

      const questionNames = [
        'q1_useful', 'q2_trainer', 'q3_aptitude', 'q4_communication',
        'q5_technical', 'q6_mock_interviews', 'q7_doubts', 'q8_schedule', 'q9_overall'
      ];

      for (const qName of questionNames) {
        const checked = feedbackForm.querySelector(`input[name="${qName}"]:checked`);
        if (!checked) {
          e.preventDefault();
          alert('Please answer all 9 placement training feedback questions before submitting.');
          const field = feedbackForm.querySelector(`input[name="${qName}"]`);
          field?.closest('fieldset')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
    });
  }
});
