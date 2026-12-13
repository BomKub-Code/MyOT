import { useEffect, useState } from 'react'
import type { Profile } from '../domain/types'
import { useRepo } from './useRepo'

type State = { status: 'loading' } | { status: 'ready'; profile: Profile | null } | { status: 'error' }

export function useProfile(): State {
  const repo = useRepo()
  const [state, setState] = useState<State>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    repo
      .getProfile()
      .then((profile) => alive && setState({ status: 'ready', profile }))
      .catch(() => alive && setState({ status: 'error' }))
    return () => {
      alive = false
    }
  }, [repo])
  return state
}
