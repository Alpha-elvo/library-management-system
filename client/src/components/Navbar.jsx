import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext'

function Navbar() {
  const { readingList } = useReadingList()

  return (
    <nav>
      <Link to="/">Library</Link>
      <span>Reading list: {readingList.length}</span>
    </nav>
  )
}

export default Navbar
