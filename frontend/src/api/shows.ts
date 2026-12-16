import type { Show, ShowDetails, ShowLikeStatus } from '../types/show'

const apiBaseUrl = (
  import.meta.env.VITE_SHOWS_API_BASE_URL?.trim() ||
  (import.meta.env.PROD ? 'https://api.flhcshows.com' : '/api')
).replace(/\/+$/, '')

export class ShowsApiError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors: Partial<Record<keyof ShowDetails, string>> = {},
  ) {
    super(message)
  }
}

async function request<T>(path = '', options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/shows${path}`, { credentials: 'include', ...options })
  } catch {
    throw new ShowsApiError('Could not reach the shows service. Please try again.')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) {
    throw new ShowsApiError(
      typeof body?.error === 'string' ? body.error : 'The shows service is unavailable. Please try again.',
      body?.fieldErrors,
    )
  }
  return body as T
}

export async function listShows(): Promise<Show[]> {
  const { shows } = await request<{ shows: Show[] }>()
  if (!Array.isArray(shows)) throw new ShowsApiError('Could not load the shows. Please try again.')
  return shows
}

export async function createShow(details: ShowDetails): Promise<Show> {
  const { show } = await request<{ show: Show }>('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(details),
  })
  if (!show || typeof show.id !== 'number') throw new ShowsApiError('Could not confirm the saved show. Please try again.')
  return show
}

export async function setShowLike(id: number, liked: boolean): Promise<ShowLikeStatus> {
  const { show } = await request<{ show: ShowLikeStatus }>(`/${id}/like`, {
    method: liked ? 'PUT' : 'DELETE',
  })
  if (show?.id !== id || typeof show.liked !== 'boolean' || !Number.isInteger(show.likeCount) || show.likeCount < 0) {
    throw new ShowsApiError('Could not confirm the like. Please try again.')
  }
  return show
}
