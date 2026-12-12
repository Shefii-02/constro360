import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'

import apiClient from '../services/apiClient'

import {
  setFeatureFlags,
} from '../modules/company/shared/store/featureAccessSlice'

import {
  Button,
  ErrorState,
  Field,
  Input,
} from '../modules/company/shared/components/ui'
import { setToken } from '../utilils/storage'



interface Permissions {
  modules?: Record<string, unknown>
  features?: Record<string, unknown>
  permissions?: string[]
}

interface User {
  id: number
  name: string
  email: string
  permissions?: Permissions
}

interface LoginResponse {
  token: string
  user: User
}

export function LoginPage(): JSX.Element {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [email, setEmail] = useState('admin@demo.test')
  const [password, setPassword] = useState('password')

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    setLoading(true)
    setError(null)

    try {
      const { data } = await apiClient.post<LoginResponse>(
        '/auth/login',
        {
          email,
          password,
        },
      )

      const { token, user } = data

      if (!token || !user) {
        throw new Error('Invalid login response')
      }

      /*
      |--------------------------------------------------------------------------
      | Save Sanctum token
      |--------------------------------------------------------------------------
      */
      setToken(token)

      /*
      |--------------------------------------------------------------------------
      | Save user
      |--------------------------------------------------------------------------
      */
      localStorage.setItem(
        'auth_user',
        JSON.stringify(user),
      )

      /*
      |--------------------------------------------------------------------------
      | User initials
      |--------------------------------------------------------------------------
      */
      const initials = user.name
        ?.split(' ')
        .map((name: string) => name.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase()

      localStorage.setItem(
        'auth_user_initials',
        initials || 'U',
      )

      /*
      |--------------------------------------------------------------------------
      | Feature / permission state
      |--------------------------------------------------------------------------
      */
      dispatch(
        setFeatureFlags({
          modules:
            (user.permissions?.modules ?? {}) as Record<string, boolean>,

          features:
            (user.permissions?.features ?? {}) as Record<string, boolean>,

          permissions:
            user.permissions?.permissions ?? [],
        }),
      )

      /*
      |--------------------------------------------------------------------------
      | Login successful
      |--------------------------------------------------------------------------
      */
      navigate('/', {
        replace: true,
      })
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Login failed'

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4"
      style={{
        background:
          'linear-gradient(180deg, var(--navy) 0%, var(--navy-deep) 100%)',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 32px), repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 32px)',
        }}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl space-y-5"
      >
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 border-[1.5px] border-[--amber] rounded-lg flex items-center justify-center font-display font-bold text-[--amber-dark]">
            C3
          </div>

          <div>
            <div className="font-display font-semibold text-lg leading-tight text-[--ink]">
              Constro360
            </div>

            <div className="font-mono text-[10px] text-[--steel] tracking-wide">
              SITE OPS PLATFORM
            </div>
          </div>
        </div>

        <div>
          <h1 className="font-display text-lg font-semibold text-[--ink]">
            Sign in
          </h1>

          <p className="text-[13px] text-[--steel] mt-0.5">
            Welcome back — pick up where you left off.
          </p>
        </div>

        <Field
          label="Email"
          htmlFor="email"
        >
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
          />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
        >
          <Input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
          />
        </Field>

        {error && (
          <ErrorState message={error} />
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full"
        >
          {loading
            ? 'Signing in…'
            : 'Sign in'}
        </Button>
      </form>
    </div>
  )
}

