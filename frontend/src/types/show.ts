export interface ShowDetails {
  headliner: string
  supportingBands: string[]
  flyerUrl: string
  date: string
  venue: string
  city: string
  state: string
}

export interface Show extends Omit<ShowDetails, 'flyerUrl'> {
  id: number
  flyerUrl: string | null
  likeCount: number
  liked: boolean
}

export type ShowLikeStatus = Pick<Show, 'id' | 'likeCount' | 'liked'>
