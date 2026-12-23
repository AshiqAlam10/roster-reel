import { createContext, useContext } from 'react'
import { useOutletContext } from 'react-router'
import type { ClubStore, MyClub } from './store'

/** Where the club side lives. The demo keeps every page under /club/demo, so its links never lead out of it. */
export function pathsFor(demo: boolean) {
  const root = demo ? '/club/demo' : ''
  return {
    clubs: demo ? root : '/club',
    club: (id: string) => `${demo ? root : '/club'}/${id}`,
    family: `${root}/family`,
    join: `${root}/join`,
  }
}

export const StoreContext = createContext<ClubStore | null>(null)

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('No store')
  return { store, paths: pathsFor(store.demo) }
}

export interface ClubOutlet {
  club: MyClub
  /** Call after changing the club's name, color or logo. */
  reloadClub: () => Promise<void>
}
export function useClub() {
  const { club, reloadClub } = useOutletContext<ClubOutlet>()
  const { store, paths } = useStore()
  return { store, club, reloadClub, base: paths.club(club.id), paths }
}
