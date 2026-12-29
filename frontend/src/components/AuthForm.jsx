import { useState } from 'react'
import { loginUser, registerUser } from '../api'

function AuthForm({ onLogin, initialMessage = '' }) {
  const [isRegister, setIsRegister] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState(initialMessage)
  const [submitting, setSubmitting] = useState(false)

  function switchMode() {
    setIsRegister((prev) => !prev)
    setError('')
    setMessage('')
    setPassword('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const trimmedEmail = email.trim()
    const trimmedName = name.trim()

    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.')
      return
    }

    if (isRegister) {
      if (trimmedName.length < 3 || trimmedName.length > 50) {
        setError('Name must be between 3 and 50 characters.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (isRegister) {
        await registerUser({
          name: trimmedName,
          email: trimmedEmail,
          password,
        })
        setMessage('Account created! Please log in.')
        setIsRegister(false)
        setName('')
        setPassword('')
      } else {
        const data = await loginUser({
          email: trimmedEmail,
          password,
        })
        onLogin(data.access_token)
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h1>{isRegister ? 'Register' : 'Login'}</h1>

      <form onSubmit={handleSubmit}>
        {isRegister && (
          <div>
            <label htmlFor="name">Name</label>
            <br />
            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={3}
              maxLength={50}
              required
            />
            <br />
            <br />
          </div>
        )}

        <div>
          <label htmlFor="email">Email</label>
          <br />
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <br />

        <div>
          <label htmlFor="password">Password</label>
          <br />
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={isRegister ? 8 : undefined}
            required
          />
        </div>

        <br />

        <button type="submit" disabled={submitting}>
          {submitting
            ? isRegister
              ? 'Registering...'
              : 'Logging in...'
            : isRegister
              ? 'Register'
              : 'Login'}
        </button>
      </form>

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}

      <br />

      <button type="button" onClick={switchMode} disabled={submitting}>
        {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
      </button>
    </div>
  )
}

export default AuthForm
