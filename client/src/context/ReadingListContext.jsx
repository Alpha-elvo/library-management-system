import {
  createContext,
  useContext,
  useEffect,
  useReducer,
} from 'react'

const ReadingListContext = createContext(null)

const STORAGE_KEY = 'readingList'

function loadReadingList() {
  try {
    const savedList = localStorage.getItem(STORAGE_KEY)

    if (!savedList) return []

    const parsedList = JSON.parse(savedList)

    return Array.isArray(parsedList)
      ? parsedList.filter(
          (book) =>
            book &&
            typeof book.id === 'number' &&
            typeof book.title === 'string',
        )
      : []
  } catch {
    return []
  }
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const alreadyExists = state.some(
        (book) => book.id === action.payload.id,
      )

      if (alreadyExists) return state

      return [...state, action.payload]
    }

    case 'REMOVE_BOOK':
      return state.filter(
        (book) => book.id !== action.payload,
      )

    case 'CLEAR_LIST':
      return []

    default:
      return state
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    undefined,
    loadReadingList,
  )

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(readingList),
      )
    } catch (error) {
      console.error('Unable to save reading list:', error)
    }
  }, [readingList])

  function addBook(book) {
    if (!book || typeof book.id !== 'number') {
      console.error('Invalid book supplied to addBook')
      return
    }

    dispatch({ type: 'ADD_BOOK', payload: book })
  }

  function removeBook(bookId) {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId })
  }

  function clearList() {
    dispatch({ type: 'CLEAR_LIST' })
  }

  return (
    <ReadingListContext.Provider
      value={{
        readingList,
        addBook,
        removeBook,
        clearList,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReadingList() {
  const context = useContext(ReadingListContext)

  if (!context) {
    throw new Error(
      'useReadingList must be used inside ReadingListProvider',
    )
  }

  return context
}
