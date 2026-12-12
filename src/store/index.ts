import { configureStore } from '@reduxjs/toolkit'
import { Fragment, createElement, useContext, useMemo, useRef, type ReactNode } from 'react'
import { Provider, ReactReduxContext, useDispatch, useSelector } from 'react-redux'
import {
  boardReducer,
  initialBoardState,
  type BoardSliceState,
} from './boardSlice'

export function createBoardStore(preloaded?: Partial<BoardSliceState>) {
  return configureStore({
    reducer: {
      board: boardReducer,
    },
    preloadedState: preloaded
      ? {
          board: {
            ...initialBoardState,
            ...preloaded,
          },
        }
      : undefined,
  })
}

export type BoardStore = ReturnType<typeof createBoardStore>
export type RootState = ReturnType<BoardStore['getState']>
export type AppDispatch = BoardStore['dispatch']

export const useBoardDispatch = useDispatch.withTypes<AppDispatch>()
export const useBoardSelector = useSelector.withTypes<RootState>()

export function BoardStoreProvider({
  store,
  initialTrackerCopyEnabled = true,
  children,
}: {
  store?: BoardStore
  initialTrackerCopyEnabled?: boolean
  children: ReactNode
}) {
  const existingRedux = useContext(ReactReduxContext)
  const initialFlag = useRef(initialTrackerCopyEnabled)
  const localStore = useMemo(
    () =>
      store ??
      (existingRedux?.store
        ? undefined
        : createBoardStore({ trackerCopyEnabled: initialFlag.current })),
    [store, existingRedux?.store],
  )

  if (!localStore) {
    return createElement(Fragment, null, children)
  }

  return createElement(Provider, { store: localStore, children })
}

export * from './boardSlice'
