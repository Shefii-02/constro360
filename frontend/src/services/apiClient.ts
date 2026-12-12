import axios, {
  type AxiosError,
} from 'axios'


import {
  getToken,
  clearAllTokens,
} from '../utilils/storage'

const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'https://constro360-api.univexa.in/api/company',

  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },

  timeout: 30000,
})

/*
|--------------------------------------------------------------------------
| Request interceptor
|--------------------------------------------------------------------------
| Add Sanctum Bearer token to every request.
*/
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken()

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (import.meta.env.DEV) {
      console.log(
        `[API] ${config.method?.toUpperCase()} ${config.url}`,
      )
    }

    return config
  },
  (error) => {
    console.error('[API Request Error]', error)

    return Promise.reject(error)
  },
)

/*
|--------------------------------------------------------------------------
| Response interceptor
|--------------------------------------------------------------------------
| If Sanctum returns 401, the token is invalid/expired.
| Clear authentication and send user to login.
*/
apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(
        `[API] ${response.status} ${response.config.url}`,
      )
    }

    return response
  },

  async (error: AxiosError) => {
    const status = error.response?.status

    if (import.meta.env.DEV) {
      console.error(
        `[API Error] ${status} ${error.config?.url}`,
        error.response?.data,
      )
    }

    /*
    |--------------------------------------------------------------------------
    | Sanctum authentication expired / invalid
    |--------------------------------------------------------------------------
    */
    if (status === 401) {
      clearAllTokens()

      window.dispatchEvent(
        new Event('unauthorized'),
      )

      /*
       * Don't use navigate() here because this file
       * is outside React.
       */
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  },
)

/*
|--------------------------------------------------------------------------
| API error helper
|--------------------------------------------------------------------------
*/
export const getErrorMessage = (
  error: unknown,
): string => {
  const axiosError = error as AxiosError<{
    message?: string
    errors?: Record<string, string[]>
  }>

  const data = axiosError.response?.data

  if (data?.message) {
    return data.message
  }

  if (data?.errors) {
    return Object.values(data.errors)
      .flat()
      .join(', ')
  }

  if (axiosError.message) {
    return axiosError.message
  }

  return 'An error occurred. Please try again.'
}

export default apiClient