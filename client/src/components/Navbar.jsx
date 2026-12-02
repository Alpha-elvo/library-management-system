import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext'

function Navbar() {
  const { readingList } = useReadingList()
  const isLoggedIn = Boolean(localStorage.getItem('access_token'))

  function logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  return (
    <nav style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '16px', flexWrap: 'wrap' }}>
      <Link to="/">Library</Link>
      <span>Reading list: {readingList.length}</span>
      <Link to="/space-booking">Space booking</Link>

      {isLoggedIn ? (
        <button type="button" onClick={logout}>Logout</button>
      ) : (
        <>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  )
}

export default Navbar
