import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'

function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
      })

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))

      navigate('/space-booking', { replace: true })
    } catch (err) {
      const message = err.response?.data?.message
      setError(Array.isArray(message) ? message.join(', ') : message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: '420px', margin: '40px auto', padding: '20px' }}>
      <h1>Create an account</h1>

      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Full name</label>
        <input
          id="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={100}
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        <label htmlFor="password">Password (minimum 8 characters)</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
          maxLength={72}
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p>Already registered? <Link to="/login">Login</Link></p>
    </main>
  )
}

export default RegisterPage
