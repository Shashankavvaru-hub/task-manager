import { useState } from 'react'

function TaskItem({ id, title, description, completed, onToggle, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(title)
  const [editDescription, setEditDescription] = useState(description)
  const [editError, setEditError] = useState('')
  const [busy, setBusy] = useState(false)

  function startEditing() {
    setEditTitle(title)
    setEditDescription(description)
    setEditError('')
    setIsEditing(true)
  }

  function cancelEditing() {
    setEditError('')
    setIsEditing(false)
  }

  async function handleSave(event) {
    event.preventDefault()
    const trimmedTitle = editTitle.trim()
    const trimmedDescription = editDescription.trim()

    if (trimmedTitle.length < 3 || trimmedTitle.length > 100) {
      setEditError('Title must be between 3 and 100 characters.')
      return
    }

    if (trimmedDescription.length < 5 || trimmedDescription.length > 500) {
      setEditError('Description must be between 5 and 500 characters.')
      return
    }

    setBusy(true)
    setEditError('')
    try {
      await onUpdate(id, { title: trimmedTitle, description: trimmedDescription })
      setIsEditing(false)
    } catch (err) {
      setEditError(err.message || 'Failed to update task.')
    } finally {
      setBusy(false)
    }
  }

  async function handleToggleClick() {
    setBusy(true)
    try {
      await onToggle(id, !completed)
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteClick() {
    setBusy(true)
    try {
      await onDelete(id)
    } finally {
      setBusy(false)
    }
  }

  if (isEditing) {
    return (
      <div>
        <form onSubmit={handleSave}>
          <input
            type="text"
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            minLength={3}
            maxLength={100}
            required
          />
          <br />
          <textarea
            value={editDescription}
            onChange={(event) => setEditDescription(event.target.value)}
            minLength={5}
            maxLength={500}
            required
          />
          <br />
          <button type="submit" disabled={busy}>
            Save
          </button>
          <button type="button" onClick={cancelEditing} disabled={busy}>
            Cancel
          </button>
          {editError && <p>{editError}</p>}
        </form>
      </div>
    )
  }

  return (
    <div>
      <h3>{title}</h3>
      <p>{description}</p>
      <p>Status: {completed ? 'Completed' : 'Pending'}</p>
      <button type="button" onClick={handleToggleClick} disabled={busy}>
        Toggle status
      </button>
      <button type="button" onClick={startEditing} disabled={busy}>
        Edit
      </button>
      <button type="button" onClick={handleDeleteClick} disabled={busy}>
        Delete
      </button>
    </div>
  )
}

export default TaskItem
