import { useCallback, useEffect, useState } from 'react'
import { createTask, deleteTask, getTasks, updateTask } from './api'
import AuthForm from './components/AuthForm'
import TaskItem from './components/taskItem'

const TOKEN_STORAGE_KEY = 'access_token'

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [authMessage, setAuthMessage] = useState('')

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [tasks, setTasks] = useState([])

  const handleLogout = useCallback((message = '') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken('')
    setTasks([])
    setError('')
    setAuthMessage(message)
  }, [])

  function handleLogin(accessToken) {
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken)
    setAuthMessage('')
    setError('')
    setToken(accessToken)
  }

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    async function loadTasks() {
      setLoading(true)
      setError('')
      try {
        const data = await getTasks(token)
        if (!cancelled) {
          setTasks(data)
        }
      } catch (err) {
        if (cancelled) {
          return
        }
        if (err.status === 401) {
          handleLogout('Session expired. Please log in again.')
        } else {
          setError(err.message || 'Failed to load tasks.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadTasks()

    return () => {
      cancelled = true
    }
  }, [token, handleLogout])

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    if (trimmedTitle.length < 3 || trimmedTitle.length > 100) {
      setError('Title must be between 3 and 100 characters.')
      return
    }

    if (trimmedDescription.length < 5 || trimmedDescription.length > 500) {
      setError('Description must be between 5 and 500 characters.')
      return
    }

    setCreating(true)
    setError('')
    try {
      const created = await createTask(token, {
        title: trimmedTitle,
        description: trimmedDescription,
        completed,
      })
      setTasks((prev) => [...prev, created])
      setTitle('')
      setDescription('')
      setCompleted(false)
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please log in again.')
      } else {
        setError(err.message || 'Failed to create task.')
      }
    } finally {
      setCreating(false)
    }
  }

  async function handleToggle(id, nextCompleted) {
    setError('')
    try {
      const updated = await updateTask(token, id, { completed: nextCompleted })
      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)))
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please log in again.')
      } else {
        setError(err.message || 'Failed to update task status.')
      }
    }
  }

  async function handleUpdate(id, updates) {
    setError('')
    try {
      const updated = await updateTask(token, id, updates)
      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)))
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please log in again.')
        return
      }
      throw err
    }
  }

  async function handleDelete(id) {
    setError('')
    try {
      await deleteTask(token, id)
      setTasks((prev) => prev.filter((task) => task.id !== id))
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please log in again.')
      } else {
        setError(err.message || 'Failed to delete task.')
      }
    }
  }

  if (!token) {
    return <AuthForm onLogin={handleLogin} initialMessage={authMessage} />
  }

  return (
    <div>
      <div>
        <button type="button" onClick={() => handleLogout('')}>
          Logout
        </button>
      </div>

      <h1>Create Task</h1>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter task title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          minLength={3}
          maxLength={100}
          required
        />

        <br />
        <br />

        <textarea
          placeholder="Enter task description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          minLength={5}
          maxLength={500}
          required
        />

        <br />
        <br />

        <input
          id="completed"
          type="checkbox"
          checked={completed}
          onChange={(event) => setCompleted(event.target.checked)}
        />
        <label htmlFor="completed">Completed</label>

        <br />
        <br />

        <button type="submit" disabled={creating}>
          {creating ? 'Adding...' : 'Add Task'}
        </button>
        {error && <p>{error}</p>}
      </form>

      <h2>Task List</h2>

      {loading ? (
        <p>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p>No tasks available. Add your first task!</p>
      ) : (
        tasks.map((task) => (
          <TaskItem
            key={task.id}
            id={task.id}
            title={task.title}
            description={task.description}
            completed={task.completed}
            onToggle={handleToggle}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))
      )}
    </div>
  )
}

export default App
