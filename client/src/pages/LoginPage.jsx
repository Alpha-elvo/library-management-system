import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', {
        email,
        password,
      })

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))

      const destination = location.state?.from?.pathname || '/space-booking'
      navigate(destination, { replace: true })
    } catch (err) {
      const message = err.response?.data?.message
      setError(Array.isArray(message) ? message.join(', ') : message || 'Login failed. Check your details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: '420px', margin: '40px auto', padding: '20px' }}>
      <h1>Login</h1>
      <p>Sign in to your library account.</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Login'}
        </button>
      </form>

      <p>Don't have an account? <Link to="/register">Register</Link></p>
    </main>
  )
}

export default LoginPage
