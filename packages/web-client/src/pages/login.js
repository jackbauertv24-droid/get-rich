import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderLogin() {
  return `
    ${navbar()}
    <div class="auth-page">
      <div class="auth-form card">
        <div class="auth-tabs">
          <button class="auth-tab active" onclick="showLoginForm()">Login</button>
          <button class="auth-tab" onclick="showRegisterForm()">Register</button>
        </div>
        
        <div id="login-form">
          <h2>Welcome Back</h2>
          <div id="login-error" class="error-message" style="display:none"></div>
          
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="login-email" placeholder="your@email.com" />
          </div>
          
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="login-password" placeholder="Password" />
          </div>
          
          <button class="btn btn-primary" style="width:100%" onclick="handleLogin()">
            Login
          </button>
          
          <div class="mt-4 text-center">
            <p class="text-muted mb-2">Or continue with</p>
            <a href="/api/auth/google" class="btn btn-secondary" style="width:100%">
              Google
            </a>
          </div>
        </div>
        
        <div id="register-form" style="display:none">
          <h2>Create Account</h2>
          <div id="register-error" class="error-message" style="display:none"></div>
          
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="reg-email" placeholder="your@email.com" />
          </div>
          
          <div class="form-group">
            <label>Username</label>
            <input type="text" id="reg-username" placeholder="username" />
          </div>
          
          <div class="form-group">
            <label>Display Name (optional)</label>
            <input type="text" id="reg-displayname" placeholder="Your Name" />
          </div>
          
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="reg-password" placeholder="Password (min 6 chars)" />
          </div>
          
          <button class="btn btn-primary" style="width:100%" onclick="handleRegister()">
            Register
          </button>
        </div>
      </div>
    </div>
  `;
}

window.showLoginForm = function() {
  document.getElementById('login-form').style.display = 'block';
  document.getElementById('register-form').style.display = 'none';
  document.querySelector('.auth-tab:nth-child(1)').classList.add('active');
  document.querySelector('.auth-tab:nth-child(2)').classList.remove('active');
};

window.showRegisterForm = function() {
  document.getElementById('login-form').style.display = 'none';
  document.getElementById('register-form').style.display = 'block';
  document.querySelector('.auth-tab:nth-child(1)').classList.remove('active');
  document.querySelector('.auth-tab:nth-child(2)').classList.add('active');
};

window.handleLogin = async function() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');

  errorEl.style.display = 'none';

  const error = await window.doLogin(email, password);
  if (error) {
    errorEl.textContent = error;
    errorEl.style.display = 'block';
  }
};

window.handleRegister = async function() {
  const email = document.getElementById('reg-email').value;
  const username = document.getElementById('reg-username').value;
  const displayName = document.getElementById('reg-displayname').value;
  const password = document.getElementById('reg-password').value;
  const errorEl = document.getElementById('register-error');

  errorEl.style.display = 'none';

  const error = await window.doRegister(email, username, password, displayName);
  if (error) {
    errorEl.textContent = error;
    errorEl.style.display = 'block';
  }
};