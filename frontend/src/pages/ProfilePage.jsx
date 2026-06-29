import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import { Card, Button, FormField, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { getProfile, updateProfile, changePassword } from '../api/endpoints';

/**
 * Validate password strength.
 * Returns an error string or empty string if valid.
 * @param {string} password
 * @returns {string}
 */
function validatePassword(password) {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain a number';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain a special character';
  return '';
}

/**
 * Mask a sensitive identifier, showing only the last 4 characters.
 * @param {string} value
 * @returns {string}
 */
function maskValue(value) {
  if (!value || value.length <= 4) return '****';
  return '****' + value.slice(-4);
}

const PROFILE_FIELDS = [
  { key: 'username', label: 'Username' },
  { key: 'address', label: 'Address', editable: true },
  { key: 'city', label: 'City', editable: true },
  { key: 'country', label: 'Country', editable: true },
  { key: 'education', label: 'Education', editable: true },
  { key: 'role', label: 'Role' },
  { key: 'is_active', label: 'Status', format: (v) => (v ? 'Active' : 'Inactive') },
  { key: 'aadhaar', label: 'Aadhaar', masked: true },
  { key: 'pan', label: 'PAN', masked: true },
];

function ProfilePage() {
  const { addToast } = useToast();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    address: '',
    city: '',
    country: '',
    education: '',
  });
  const [saving, setSaving] = useState(false);

  // Change password state
  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProfile();
      setProfile(data);
      setEditData({
        address: data.address || '',
        city: data.city || '',
        country: data.country || '',
        education: data.education || '',
      });
    } catch (err) {
      addToast('error', err?.response?.data?.detail || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateProfile(editData);
      setProfile(updated);
      setIsEditing(false);
      addToast('success', 'Profile updated successfully');
    } catch (err) {
      addToast('error', err?.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (profile) {
      setEditData({
        address: profile.address || '',
        city: profile.city || '',
        country: profile.country || '',
        education: profile.education || '',
      });
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));

    // Inline validation
    const newErrors = { ...passwordErrors };
    if (name === 'new_password') {
      const pwErr = validatePassword(value);
      newErrors.new_password = pwErr || undefined;
      if (passwordForm.confirm_password && value !== passwordForm.confirm_password) {
        newErrors.confirm_password = 'Passwords do not match';
      } else {
        newErrors.confirm_password = undefined;
      }
    }
    if (name === 'confirm_password') {
      if (value !== passwordForm.new_password) {
        newErrors.confirm_password = 'Passwords do not match';
      } else {
        newErrors.confirm_password = undefined;
      }
    }
    setPasswordErrors(newErrors);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const errors = {};
    if (!passwordForm.old_password) {
      errors.old_password = 'Current password is required';
    }
    const pwErr = validatePassword(passwordForm.new_password);
    if (pwErr) {
      errors.new_password = pwErr;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      errors.confirm_password = 'Passwords do not match';
    }
    if (Object.values(errors).some(Boolean)) {
      setPasswordErrors(errors);
      return;
    }

    setChangingPassword(true);
    try {
      await changePassword(passwordForm.old_password, passwordForm.new_password);
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' });
      setPasswordErrors({});
      addToast('success', 'Password changed successfully');
    } catch (err) {
      const message =
        err?.response?.data?.detail || 'Current password is incorrect';
      addToast('error', message);
    } finally {
      setChangingPassword(false);
    }
  };

  const renderFieldValue = (field) => {
    if (!profile) return '—';
    const raw = profile[field.key];
    if (field.masked) return maskValue(raw);
    if (field.format) return field.format(raw);
    return raw != null ? String(raw) : '—';
  };

  return (
    <Layout>
      <div className="space-y-8">
        <h1 className="text-2xl font-semibold text-foreground">My Profile</h1>

        {/* Section 1 — Profile Information */}
        <Card header="Profile Information">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton width={120} height={16} />
                  <Skeleton width={200} height={16} />
                </div>
              ))}
            </div>
          ) : isEditing ? (
            <div className="space-y-5">
              {/* Non-editable username shown as text */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 items-center">
                <span className="text-sm font-medium text-foreground-muted">
                  Username
                </span>
                <span className="sm:col-span-2 text-sm text-foreground">
                  {profile?.username || '—'}
                </span>
              </div>

              <FormField
                label="Address"
                name="address"
                value={editData.address}
                onChange={handleEditChange}
              />
              <FormField
                label="City"
                name="city"
                value={editData.city}
                onChange={handleEditChange}
              />
              <FormField
                label="Country"
                name="country"
                value={editData.country}
                onChange={handleEditChange}
              />
              <FormField
                label="Education"
                name="education"
                value={editData.education}
                onChange={handleEditChange}
              />

              <div className="flex items-center gap-3 pt-2">
                <Button
                  variant="primary"
                  onClick={handleSave}
                  loading={saving}
                  disabled={saving}
                >
                  Save
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {PROFILE_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1 items-center"
                >
                  <span className="text-sm font-medium text-foreground-muted">
                    {field.label}
                  </span>
                  <span className="sm:col-span-2 text-sm text-foreground">
                    {renderFieldValue(field)}
                  </span>
                </div>
              ))}

              <div className="pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setIsEditing(true)}
                >
                  Edit
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Section 2 — Change Password */}
        <Card header="Change Password">
          <form onSubmit={handlePasswordSubmit} className="space-y-5 max-w-md">
            <FormField
              label="Current Password"
              name="old_password"
              type="password"
              value={passwordForm.old_password}
              onChange={handlePasswordChange}
              error={passwordErrors.old_password}
              required
            />
            <FormField
              label="New Password"
              name="new_password"
              type="password"
              value={passwordForm.new_password}
              onChange={handlePasswordChange}
              error={passwordErrors.new_password}
              required
            />
            <FormField
              label="Confirm New Password"
              name="confirm_password"
              type="password"
              value={passwordForm.confirm_password}
              onChange={handlePasswordChange}
              error={passwordErrors.confirm_password}
              required
            />

            <Button
              type="submit"
              variant="primary"
              loading={changingPassword}
              disabled={changingPassword}
            >
              Change Password
            </Button>
          </form>
        </Card>
      </div>
    </Layout>
  );
}

export default ProfilePage;
