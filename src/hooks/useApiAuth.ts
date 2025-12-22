import { useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { apiService } from '@/services/api';

/**
 * Hook to initialize the API service with Auth0 token getter
 * This ensures all API requests automatically include the Authorization header
 */
export function useApiAuth() {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  useEffect(() => {
    if (isAuthenticated) {
      // Set up the token getter for the API service
      apiService.setTokenGetter(async () => {
        return await getAccessTokenSilently({
          authorizationParams: {
            audience: 'https://api.timeline-builder.westcivilization.org',
          },
        });
      });
    }
  }, [getAccessTokenSilently, isAuthenticated]);
}

