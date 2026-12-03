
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

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');

  const formData = new FormData(loginForm);

  try {
    await api.login({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    loginForm.reset();
    updateAccount();
  } catch (error) {
    showMessage(error.message);
  }
});

signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');

  const formData = new FormData(signupForm);

  try {
    await api.signup({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
    });

    signupForm.reset();
    updateAccount();
  } catch (error) {
    showMessage(error.message);
  }
});

logoutButton.addEventListener('click', () => {
  api.logout();
  showMessage('You have logged out.');
  updateAccount();
});

updateAccount();
