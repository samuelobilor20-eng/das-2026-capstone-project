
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

function redirectByRole() {
  const user = api.currentUser();

  if (!user) return;

  if (user.role === 'organizer') {
    window.location.replace('/organizer');
    return;
  }

  // Staff dashboard has not been created yet.
  // Keep staff users on the main page instead of opening a missing route.
  window.location.replace('/');
}

// Login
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

    redirectByRole();
  } catch (error) {
    showMessage(error.message);
  }
});

// Signup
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

    redirectByRole();
  } catch (error) {
    showMessage(error.message);
  }
});

// Logout
logoutButton.addEventListener('click', () => {
  api.logout();
  showMessage('You have logged out.');
  updateAccount();
});

updateAccount();
