import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { authApi } from '../../api/authApi';

const FB_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID;

const loadFacebookSdk = (appId) =>
  new Promise((resolve, reject) => {
    if (window.FB) {
      resolve(window.FB);
      return;
    }

    const timeout = setTimeout(() => {
      reject(
        new Error(
          'Facebook SDK failed to load. Disable Tracking Prevention or ad blockers for localhost and try again.'
        )
      );
    }, 8000);

    window.fbAsyncInit = function () {
      clearTimeout(timeout);
      window.FB.init({
        appId,
        cookie: true,
        xfbml: false,
        version: 'v21.0',
      });
      resolve(window.FB);
    };

    if (!document.getElementById('facebook-jssdk')) {
      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/en_US/sdk.js';
      script.async = true;
      script.defer = true;
      script.onerror = () => {
        clearTimeout(timeout);
        reject(
          new Error(
            'Could not load Facebook SDK (blocked by browser privacy settings or network).'
          )
        );
      };
      document.body.appendChild(script);
    }
  });

export default function FacebookLoginButton({ onSuccess, onError }) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (FB_APP_ID && FB_APP_ID !== 'unconfigured') {
      loadFacebookSdk(FB_APP_ID).catch(() => {});
    }
  }, []);

  const handleFacebookLogin = async () => {
    if (!FB_APP_ID || FB_APP_ID === 'unconfigured') {
      onError?.('Facebook Login is not configured (missing VITE_FACEBOOK_APP_ID in frontend/.env).');
      return;
    }

    if (window.location.protocol !== 'https:') {
      onError?.(
        'Facebook Login requires HTTPS (https://localhost:5173). Enable local HTTPS in Vite to use Facebook sign-in.'
      );
      return;
    }

    setLoading(true);
    try {
      const FB = await loadFacebookSdk(FB_APP_ID);

      // Note: FB.login callback MUST be synchronous (not async)
      FB.login(
        (response) => {
          if (!response?.authResponse?.accessToken) {
            setLoading(false);
            onError?.('Facebook login was cancelled or did not return an access token.');
            return;
          }

          authApi
            .facebookLogin(response.authResponse.accessToken)
            .then((res) => {
              onSuccess?.(res.data.user);
            })
            .catch((err) => {
              onError?.(err.message || 'Facebook authentication failed on server.');
            })
            .finally(() => {
              setLoading(false);
            });
        },
        { scope: 'public_profile,email' }
      );
    } catch (err) {
      setLoading(false);
      onError?.(err.message || 'Failed to initialize Facebook Login.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleFacebookLogin}
      disabled={loading}
      className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#166FE5] transition disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.235 2.686.235v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.269h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
        </svg>
      )}
      <span>{loading ? 'Connecting to Facebook...' : 'Continue with Facebook'}</span>
    </button>
  );
}