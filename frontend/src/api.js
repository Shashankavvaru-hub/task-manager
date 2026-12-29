const API_BASE_URL = 'http://localhost:8000'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function parseErrorMessage(response) {
  let data = null
  try {
    data = await response.json()
  } catch {
    return `Request failed (${response.status})`
  }

  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors
      .map((err) => {
        const field = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : ''
        return field ? `${field}: ${err.msg}` : err.msg
      })
      .join(', ')
  }

  if (typeof data?.detail === 'string') {
    return data.detail
  }

  return `Request failed (${response.status})`
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    throw new ApiError('Unable to reach the server. Make sure the backend is running.', 0)
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response)
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  }
}

export function registerUser({ name, email, password }) {
  return request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  })
}

export function loginUser({ email, password }) {
  const formBody = new URLSearchParams({
    username: email,
    password,
  })

  return request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody,
  })
}

export function getTasks(token) {
  return request('/tasks/', {
    headers: authHeaders(token),
  })
}

export function createTask(token, task) {
  return request('/tasks/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(task),
  })
}

export function updateTask(token, id, updates) {
  return request(`/tasks/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(updates),
  })
}

export function deleteTask(token, id) {
  return request(`/tasks/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}
