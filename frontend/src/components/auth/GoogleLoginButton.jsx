import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { authApi } from '../../api/authApi';

export default function GoogleLoginButton({ onSuccess, onError }) {
  const [loading, setLoading] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const isConfigured = clientId && clientId !== 'your_google_client_id';

  if (!isConfigured) {
    return (
      <button
        type="button"
        onClick={() =>
          onError?.(
            'Google Client ID is not configured. Add VITE_GOOGLE_CLIENT_ID in frontend/.env.'
          )
        }
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <span>Continue with Google (Configure Client ID)</span>
      </button>
    );
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      onError?.('Google did not return an ID token.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.googleLogin(credentialResponse.credential);
      onSuccess?.(response.data.user);
    } catch (err) {
      onError?.(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`w-full flex justify-center ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
      <GoogleLogin
        onSuccess={handleGoogleSuccess}
        onError={() => onError?.('Google sign-in popup failed or was cancelled.')}
        text="continue_with"
        shape="rectangular"
        size="large"
        width="320"
      />
    </div>
  );
}