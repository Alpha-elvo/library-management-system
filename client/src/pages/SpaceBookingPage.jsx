import { useState } from 'react'

function SpaceBookingPage() {
  const [space, setSpace] = useState('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [message, setMessage] = useState('')

  const today = new Date().toISOString().split('T')[0]

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('Your form details are valid. Booking submission is not available yet because the backend booking endpoint has not been implemented.')
  }

  return (
    <main style={{ maxWidth: '500px', margin: '40px auto', padding: '20px' }}>
      <h1>Space Booking</h1>
      <p>Select a space and preferred time.</p>
      <p><strong>Demo form:</strong> These spaces do not represent live availability.</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="space">Select space</label>
        <select
          id="space"
          value={space}
          onChange={(event) => setSpace(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        >
          <option value="">Choose a space</option>
          <option value="Study Room A">Study Room A</option>
          <option value="Study Room B">Study Room B</option>
          <option value="Computer Lab">Computer Lab</option>
        </select>

        <label htmlFor="date">Date</label>
        <input
          id="date"
          type="date"
          min={today}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        <label htmlFor="startTime">Start time</label>
        <input
          id="startTime"
          type="time"
          value={startTime}
          onChange={(event) => setStartTime(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        <label htmlFor="endTime">End time</label>
        <input
          id="endTime"
          type="time"
          value={endTime}
          onChange={(event) => setEndTime(event.target.value)}
          required
          style={{ display: 'block', width: '100%', margin: '8px 0 16px', padding: '10px' }}
        />

        {endTime && startTime && endTime <= startTime && (
          <p role="alert" style={{ color: 'red' }}>
            End time must be later than start time.
          </p>
        )}

        <button
          type="submit"
          disabled={!space || !date || !startTime || !endTime || endTime <= startTime}
        >
          Validate booking details
        </button>
      </form>

      {message && <p role="status">{message}</p>}
    </main>
  )
}

export default SpaceBookingPage
