import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { Card, FormField, Button, LoadingSpinner } from '../components/ui';
import { useToast } from '../components/ui/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { getUserById, createUser, updateUser } from '../api/endpoints';
import { validateAadhaar, validatePAN } from '../utils/validators';

const EDUCATION_OPTIONS = [
  { value: '', label: 'Select education' },
  { value: 'Bachelors', label: 'Bachelors' },
  { value: 'Masters', label: 'Masters' },
  { value: 'PhD', label: 'PhD' },
  { value: 'Other', label: 'Other' },
];

const ROLE_OPTIONS = [
  { value: '', label: 'Select role' },
  { value: 'Admin', label: 'Admin' },
  { value: 'User', label: 'User' },
];

const INITIAL_FORM = {
  username: '',
  password: '',
  address: '',
  city: '',
  country: '',
  aadhaar_number: '',
  pan_number: '',
  education: '',
  role: '',
};

/**
 * Validate a single field and return an error string or empty string.
 * @param {string} name
 * @param {string} value
 * @param {boolean} isEditMode
 * @returns {string}
 */
function validateField(name, value, isEditMode) {
  const trimmed = typeof value === 'string' ? value.trim() : '';

  switch (name) {
    case 'username':
      if (!isEditMode) {
        if (!trimmed) return 'Username is required';
        if (trimmed.length < 3) return 'Username must be at least 3 characters';
      }
      return '';

    case 'password':
      if (!isEditMode && !trimmed) return 'Password is required';
      return '';

    case 'city':
      if (!trimmed) return 'City is required';
      return '';

    case 'country':
      if (!trimmed) return 'Country is required';
      return '';

    case 'aadhaar_number':
      if (trimmed && !validateAadhaar(trimmed)) return 'Invalid Aadhaar number';
      return '';

    case 'pan_number':
      if (trimmed && !validatePAN(trimmed)) return 'Invalid PAN number';
      return '';

    default:
      return '';
  }
}

/**
 * Validate all form fields and return an errors object.
 * @param {Object} formData
 * @param {boolean} isEditMode
 * @returns {Object}
 */
function validateAll(formData, isEditMode) {
  const errors = {};
  for (const key of Object.keys(formData)) {
    const error = validateField(key, formData[key], isEditMode);
    if (error) {
      errors[key] = error;
    }
  }
  return errors;
}

function UserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { isAdmin } = useAuth();

  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;

    let cancelled = false;

    async function fetchUser() {
      try {
        setLoading(true);
        const user = await getUserById(id);
        if (cancelled) return;
        setFormData({
          username: user.username || '',
          password: '',
          address: user.address || '',
          city: user.city || '',
          country: user.country || '',
          aadhaar_number: user.aadhaar_number || '',
          pan_number: user.pan_number || '',
          education: user.education || '',
          role: user.role || '',
        });
      } catch (err) {
        if (cancelled) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          addToast('error', 'Failed to load user');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchUser();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, addToast]);

  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      const newValue = name === 'pan_number' ? value.toUpperCase() : value;

      setFormData((prev) => ({ ...prev, [name]: newValue }));

      if (touched[name]) {
        const error = validateField(name, newValue, isEditMode);
        setErrors((prev) => {
          if (error) return { ...prev, [name]: error };
          const next = { ...prev };
          delete next[name];
          return next;
        });
      }
    },
    [touched, isEditMode],
  );

  const handleBlur = useCallback(
    (e) => {
      const { name, value } = e.target;
      setTouched((prev) => ({ ...prev, [name]: true }));

      const error = validateField(name, value, isEditMode);
      setErrors((prev) => {
        if (error) return { ...prev, [name]: error };
        const next = { ...prev };
        delete next[name];
        return next;
      });
    },
    [isEditMode],
  );

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      const allTouched = {};
      for (const key of Object.keys(formData)) {
        allTouched[key] = true;
      }
      setTouched(allTouched);

      const validationErrors = validateAll(formData, isEditMode);
      setErrors(validationErrors);

      if (Object.keys(validationErrors).length > 0) return;

      const payload = { ...formData };
      if (isEditMode && !payload.password) {
        delete payload.password;
      }

      setSubmitting(true);
      try {
        if (isEditMode) {
          await updateUser(id, payload);
          addToast('success', 'User updated');
        } else {
          await createUser(payload);
          addToast('success', 'User created');
        }
        navigate('/users');
      } catch (err) {
        if (err?.response?.status === 422) {
          const detail = err.response.data?.detail;
          if (Array.isArray(detail)) {
            const fieldErrors = {};
            for (const item of detail) {
              const fieldName =
                item.loc?.[item.loc.length - 1] || item.field || 'unknown';
              fieldErrors[fieldName] = item.msg || item.message || 'Invalid value';
            }
            setErrors((prev) => ({ ...prev, ...fieldErrors }));
          } else {
            addToast(
              'error',
              typeof detail === 'string' ? detail : 'Validation error',
            );
          }
        } else {
          addToast(
            'error',
            err?.response?.data?.detail ||
              err?.response?.data?.message ||
              'An error occurred',
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [formData, isEditMode, id, addToast, navigate],
  );

  const handleCancel = useCallback(() => {
    navigate('/users');
  }, [navigate]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24">
          <LoadingSpinner size="lg" label="Loading user…" />
        </div>
      </Layout>
    );
  }

  if (notFound) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <h2 className="text-xl font-semibold text-foreground">User Not Found</h2>
          <p className="text-sm text-foreground-muted">
            The user you are looking for does not exist or has been removed.
          </p>
          <Button variant="secondary" onClick={handleCancel}>
            Back to Users
          </Button>
        </div>
      </Layout>
    );
  }

  const pageTitle = isEditMode ? 'Edit User' : 'Create User';

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">{pageTitle}</h1>
      </div>

      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
            <FormField
              label="Username"
              name="username"
              type="text"
              value={formData.username}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.username}
              required
              disabled={isEditMode}
              placeholder="Enter username"
            />

            <FormField
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.password}
              required={!isEditMode}
              placeholder={
                isEditMode
                  ? 'Leave blank to keep current'
                  : 'Enter password'
              }
            />

            <FormField
              label="Address"
              name="address"
              type="text"
              value={formData.address}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.address}
              placeholder="Enter address"
            />

            <FormField
              label="City"
              name="city"
              type="text"
              value={formData.city}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.city}
              required
              placeholder="Enter city"
            />

            <FormField
              label="Country"
              name="country"
              type="text"
              value={formData.country}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.country}
              required
              placeholder="Enter country"
            />

            <FormField
              label="Aadhaar Number"
              name="aadhaar_number"
              type="text"
              value={formData.aadhaar_number}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.aadhaar_number}
              placeholder="Enter Aadhaar number"
            />

            <FormField
              label="PAN Number"
              name="pan_number"
              type="text"
              value={formData.pan_number}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.pan_number}
              placeholder="Enter PAN number"
            />

            <FormField
              label="Education"
              name="education"
              type="select"
              value={formData.education}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.education}
              options={EDUCATION_OPTIONS}
              placeholder="Select education"
            />

            {isAdmin() && (
              <FormField
                label="Role"
                name="role"
                type="select"
                value={formData.role}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.role}
                options={ROLE_OPTIONS}
                placeholder="Select role"
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {isEditMode ? 'Update User' : 'Create User'}
            </Button>
          </div>
        </form>
      </Card>
    </Layout>
  );
}

export default UserFormPage;
