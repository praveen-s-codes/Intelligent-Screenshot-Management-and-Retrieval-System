/* ==========================================================================
   ScreenshotIQ Auth Pages Script (login.html, signup.html, forgot-password.html)
   ========================================================================== */

(() => {
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const REMEMBER_EMAIL_KEY = 'screenshotiq_remembered_email';
  const SESSION_KEY = 'screenshotiq_session';

  const saveSessionAndRedirect = (email, name) => {
    try {
      const derivedName =
        name ||
        String(email || '')
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
      window.localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ email, name: derivedName, signedInAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage restrictions
    }
    window.setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 550);
  };

  if (window.location.pathname.endsWith('login.html')) {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'create') {
      window.location.replace('signup.html');
      return;
    }
  }

  const setFieldError = (groupEl, inputEl, errorEl, message) => {
    if (!groupEl || !inputEl) return;
    if (message) {
      groupEl.classList.add('has-error');
      inputEl.setAttribute('aria-invalid', 'true');
      const span = errorEl ? errorEl.querySelector('span') : null;
      if (span) span.textContent = message;
    } else {
      groupEl.classList.remove('has-error');
      inputEl.removeAttribute('aria-invalid');
    }
  };

  const setAlert = (alertEl, type, message) => {
    if (!alertEl) return;
    alertEl.className = 'form-alert';
    alertEl.innerHTML = '';
    if (!message) return;

    const iconSvg =
      type === 'error'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';

    alertEl.classList.add('is-visible', type === 'error' ? 'form-alert--error' : 'form-alert--success');
    alertEl.innerHTML = `${iconSvg}<span>${message}</span>`;
  };

  document.querySelectorAll('[data-toggle-password]').forEach((toggleBtn) => {
    toggleBtn.addEventListener('click', () => {
      const inputId = toggleBtn.getAttribute('data-toggle-password');
      const input = document.getElementById(inputId);
      if (!input) return;

      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      toggleBtn.setAttribute('aria-pressed', String(isHidden));
      toggleBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');

      const eye = toggleBtn.querySelector('.icon-eye');
      const eyeOff = toggleBtn.querySelector('.icon-eye-off');
      if (eye && eyeOff) {
        eye.style.display = isHidden ? 'none' : 'block';
        eyeOff.style.display = isHidden ? 'block' : 'none';
      }
    });
  });

  const signinForm = document.getElementById('signin-form');
  if (signinForm) {
    const signinAlert = document.getElementById('signin-alert');
    const signinEmail = document.getElementById('signin-email');
    const signinEmailGroup = document.getElementById('signin-email-group');
    const signinEmailError = document.getElementById('signin-email-error');
    const signinPassword = document.getElementById('signin-password');
    const signinPasswordGroup = document.getElementById('signin-password-group');
    const signinPasswordError = document.getElementById('signin-password-error');
    const rememberCheckbox = document.getElementById('remember-me');
    const signinSubmitBtn = document.getElementById('signin-submit');

    try {
      const savedEmail = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (savedEmail && signinEmail && rememberCheckbox) {
        signinEmail.value = savedEmail;
        rememberCheckbox.checked = true;
      }
    } catch {
      // Ignore storage restrictions
    }

    const validateSigninEmail = () => {
      const val = (signinEmail?.value || '').trim();
      if (!val) {
        setFieldError(signinEmailGroup, signinEmail, signinEmailError, 'Email address is required.');
        return false;
      }
      if (!EMAIL_REGEX.test(val)) {
        setFieldError(signinEmailGroup, signinEmail, signinEmailError, 'Please enter a valid email address.');
        return false;
      }
      setFieldError(signinEmailGroup, signinEmail, signinEmailError, '');
      return true;
    };

    const validateSigninPassword = () => {
      const val = signinPassword?.value || '';
      if (!val) {
        setFieldError(signinPasswordGroup, signinPassword, signinPasswordError, 'Please enter your password.');
        return false;
      }
      if (val.length < 8) {
        setFieldError(signinPasswordGroup, signinPassword, signinPasswordError, 'Password must be at least 8 characters.');
        return false;
      }
      setFieldError(signinPasswordGroup, signinPassword, signinPasswordError, '');
      return true;
    };

    signinEmail?.addEventListener('input', () => {
      if (signinEmailGroup?.classList.contains('has-error')) validateSigninEmail();
    });
    signinEmail?.addEventListener('blur', () => {
      if (signinEmail.value.trim() !== '') validateSigninEmail();
    });
    signinPassword?.addEventListener('input', () => {
      if (signinPasswordGroup?.classList.contains('has-error')) validateSigninPassword();
    });

    signinForm.addEventListener('submit', (event) => {
      event.preventDefault();
      setAlert(signinAlert, '', '');

      const emailValid = validateSigninEmail();
      const passValid = validateSigninPassword();

      if (!emailValid || !passValid) {
        setAlert(signinAlert, 'error', 'Please fix the highlighted fields before signing in.');
        if (!emailValid && signinEmail) signinEmail.focus();
        else if (!passValid && signinPassword) signinPassword.focus();
        return;
      }

      const emailValue = signinEmail.value.trim();

      try {
        if (rememberCheckbox && rememberCheckbox.checked) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, emailValue);
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }

      const labelEl = signinSubmitBtn ? signinSubmitBtn.querySelector('span') : null;
      const originalLabel = labelEl ? labelEl.textContent : 'Sign In';

      if (signinSubmitBtn) {
        signinSubmitBtn.disabled = true;
        signinSubmitBtn.setAttribute('aria-busy', 'true');
        signinSubmitBtn.classList.add('is-loading');
        if (labelEl) labelEl.textContent = 'Signing In...';
      }

      window.setTimeout(() => {
        if (signinSubmitBtn) {
          signinSubmitBtn.disabled = false;
          signinSubmitBtn.removeAttribute('aria-busy');
          signinSubmitBtn.classList.remove('is-loading');
          if (labelEl) labelEl.textContent = originalLabel;
        }
        setAlert(signinAlert, 'success', `Signed in as ${emailValue}. Opening your workspace...`);
        saveSessionAndRedirect(emailValue);
      }, 420);
    });
  }

  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    const signupAlert = document.getElementById('signup-alert');
    const signupName = document.getElementById('signup-name');
    const signupNameGroup = document.getElementById('signup-name-group');
    const signupNameError = document.getElementById('signup-name-error');
    const signupEmail = document.getElementById('signup-email');
    const signupEmailGroup = document.getElementById('signup-email-group');
    const signupEmailError = document.getElementById('signup-email-error');
    const signupPassword = document.getElementById('signup-password');
    const signupPasswordGroup = document.getElementById('signup-password-group');
    const signupPasswordError = document.getElementById('signup-password-error');

    signupName?.addEventListener('input', () => {
      if (signupNameGroup?.classList.contains('has-error') && signupName.value.trim().length >= 2) {
        setFieldError(signupNameGroup, signupName, signupNameError, '');
      }
    });
    signupEmail?.addEventListener('input', () => {
      if (signupEmailGroup?.classList.contains('has-error') && EMAIL_REGEX.test(signupEmail.value.trim())) {
        setFieldError(signupEmailGroup, signupEmail, signupEmailError, '');
      }
    });
    signupPassword?.addEventListener('input', () => {
      if (signupPasswordGroup?.classList.contains('has-error') && signupPassword.value.length >= 8) {
        setFieldError(signupPasswordGroup, signupPassword, signupPasswordError, '');
      }
    });

    signupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      setAlert(signupAlert, '', '');

      const nameVal = (signupName?.value || '').trim();
      const emailVal = (signupEmail?.value || '').trim();
      const passVal = signupPassword?.value || '';

      let hasErrors = false;
      if (nameVal.length < 2) {
        setFieldError(signupNameGroup, signupName, signupNameError, 'Please enter your full name.');
        hasErrors = true;
      } else {
        setFieldError(signupNameGroup, signupName, signupNameError, '');
      }

      if (!emailVal || !EMAIL_REGEX.test(emailVal)) {
        setFieldError(signupEmailGroup, signupEmail, signupEmailError, 'Please enter a valid email address.');
        hasErrors = true;
      } else {
        setFieldError(signupEmailGroup, signupEmail, signupEmailError, '');
      }

      if (passVal.length < 8) {
        setFieldError(signupPasswordGroup, signupPassword, signupPasswordError, 'Password must be at least 8 characters.');
        hasErrors = true;
      } else {
        setFieldError(signupPasswordGroup, signupPassword, signupPasswordError, '');
      }

      if (hasErrors) {
        setAlert(signupAlert, 'error', 'Please complete all fields correctly to create your account.');
        signupForm.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }

      const signupSubmitBtn = signupForm.querySelector('.auth-submit-btn');
      if (signupSubmitBtn) {
        signupSubmitBtn.disabled = true;
        signupSubmitBtn.setAttribute('aria-busy', 'true');
        signupSubmitBtn.classList.add('is-loading');
      }

      window.setTimeout(() => {
        if (signupSubmitBtn) {
          signupSubmitBtn.disabled = false;
          signupSubmitBtn.removeAttribute('aria-busy');
          signupSubmitBtn.classList.remove('is-loading');
        }
        setAlert(signupAlert, 'success', `Workspace created for ${nameVal} (${emailVal}). Opening your dashboard...`);
        saveSessionAndRedirect(emailVal, nameVal);
      }, 360);
    });
  }

  const forgotForm = document.getElementById('forgot-form');
  if (forgotForm) {
    const forgotAlert = document.getElementById('forgot-alert');
    const forgotEmail = document.getElementById('forgot-email');
    const forgotEmailGroup = document.getElementById('forgot-email-group');
    const forgotEmailError = document.getElementById('forgot-email-error');

    forgotEmail?.addEventListener('input', () => {
      if (forgotEmailGroup?.classList.contains('has-error') && EMAIL_REGEX.test(forgotEmail.value.trim())) {
        setFieldError(forgotEmailGroup, forgotEmail, forgotEmailError, '');
      }
    });

    forgotForm.addEventListener('submit', (event) => {
      event.preventDefault();
      setAlert(forgotAlert, '', '');
      const val = (forgotEmail?.value || '').trim();

      if (!val || !EMAIL_REGEX.test(val)) {
        setFieldError(forgotEmailGroup, forgotEmail, forgotEmailError, 'Please enter a valid email address to receive a reset link.');
        setAlert(forgotAlert, 'error', 'Enter the email address associated with your account.');
        forgotEmail?.focus();
        return;
      }

      setFieldError(forgotEmailGroup, forgotEmail, forgotEmailError, '');
      setAlert(forgotAlert, 'success', `If an account matches ${val}, a password reset link has been prepared.`);
    });
  }
})();
