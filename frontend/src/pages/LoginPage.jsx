import { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, FormField, ThemeToggle } from '../components/ui';
import { validateRequired } from '../utils/validators';

/**
 * Login page — standalone full-page centered layout (NOT wrapped in Layout).
 * Handles authentication with inline error display.
 */
function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    // Clear API error on any change
    if (apiError) {
      setApiError('');
    }
  }, [apiError]);

  const validateField = useCallback((name, value) => {
    if (name === 'username') {
      return validateRequired(value, 'Username');
    }
    if (name === 'password') {
      return validateRequired(value, 'Password');
    }
    return null;
  }, []);

  const handleBlur = useCallback((e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setErrors((prev) => {
      if (error) {
        return { ...prev, [name]: error };
      }
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, [validateField]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    // Validate all fields
    const usernameError = validateRequired(formData.username, 'Username');
    const passwordError = validateRequired(formData.password, 'Password');
    const newErrors = {};
    if (usernameError) newErrors.username = usernameError;
    if (passwordError) newErrors.password = passwordError;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    setApiError('');

    try {
      await login(formData.username, formData.password);
      navigate(from, { replace: true });
    } catch (err) {
      const message =
        err?.response?.data?.error ??
        err?.response?.data?.message ??
        err?.message ??
        'Invalid username or password';
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, login, navigate, from]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Theme toggle — top-right corner */}
      <div className="fixed top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm">
        {/* App title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            User Management System
          </h1>
          <p className="mt-2 text-sm text-foreground-muted">
            Sign in to your account
          </p>
        </div>

        {/* Login card */}
        <div className="border border-border rounded-lg bg-surface px-6 py-8">
          <form onSubmit={handleSubmit} noValidate>
            <div className="space-y-5">
              {/* Username field */}
              <div onBlur={handleBlur}>
                <FormField
                  label="Username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  error={errors.username}
                  required
                  placeholder="Enter your username"
                  disabled={isSubmitting}
                />
              </div>

              {/* Password field */}
              <div onBlur={handleBlur}>
                <FormField
                  label="Password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                  required
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                />
              </div>

              {/* API error message — inline below form fields */}
              {apiError && (
                <p
                  role="alert"
                  className="text-sm text-error text-center"
                >
                  {apiError}
                </p>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={isSubmitting}
                disabled={isSubmitting}
                className="w-full"
              >
                Sign In
              </Button>
            </div>
          </form>
        </div>

        {/* Demo credentials hint */}
        <p className="mt-6 text-center text-xs text-foreground-muted">
          Demo: admin / Admin@123
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
