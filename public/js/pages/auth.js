
import * as api from '../api.js';

const loginForm = document.querySelector('#login-form');
const signupForm = document.querySelector('#signup-form');
const authForms = document.querySelector('#auth-forms');
const authStatus = document.querySelector('#auth-status');
const authMessage = document.querySelector('#auth-message');
const logoutButton = document.querySelector('#logout-button');

function showMessage(message = '') {
  authMessage.textContent = message;
}

function updateAccount() {
  const user = api.currentUser();

  if (user) {
    authStatus.textContent = `Logged in as ${user.name} (${user.role})`;
    authForms.hidden = true;
    logoutButton.hidden = false;
  } else {
    authStatus.textContent = 'You are not logged in.';
    authForms.hidden = false;
    logoutButton.hidden = true;
  }
}

// Login with the selected role.
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');

  const formData = new FormData(loginForm);

  try {
    await api.login({
      email: formData.get('email'),
      password: formData.get('password'),
      role: formData.get('role'),
    });

    loginForm.reset();
    updateAccount();
  } catch (error) {
    showMessage(error.message);
  }
});

// Create an account with the selected starting role.
signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');

  const formData = new FormData(signupForm);

  try {
    await api.signup({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      role: formData.get('role'),
    });

    signupForm.reset();
    updateAccount();
  } catch (error) {
    showMessage(error.message);
  }
});

// Log out.
logoutButton.addEventListener('click', () => {
  api.logout();
  showMessage('You have logged out.');
  updateAccount();
});

updateAccount();
