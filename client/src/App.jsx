import { Routes, Route } from 'react-router-dom'
import { ReadingListProvider } from './context/ReadingListContext'
import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import BookDetail from './pages/BookDetail'

function App() {
  return (
    <ReadingListProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
      </Routes>
    </ReadingListProvider>
  )
}

export default App
