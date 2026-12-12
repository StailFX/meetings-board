import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type BoardStatusMessage = {
  text: string
  error?: boolean
}

export type BoardSliceState = {
  meetingFilter: string
  assigneeFilter: string
  statusMessage: BoardStatusMessage | null
  busyTaskId: string | null
  copiedTaskId: string | null
  trackerCopyEnabled: boolean
}

export const initialBoardState: BoardSliceState = {
  meetingFilter: '',
  assigneeFilter: '',
  statusMessage: null,
  busyTaskId: null,
  copiedTaskId: null,
  trackerCopyEnabled: true,
}

const boardSlice = createSlice({
  name: 'board',
  initialState: initialBoardState,
  reducers: {
    setMeetingFilter(state, action: PayloadAction<string>) {
      state.meetingFilter = action.payload
    },
    setAssigneeFilter(state, action: PayloadAction<string>) {
      state.assigneeFilter = action.payload
    },
    resetFilters(state) {
      state.meetingFilter = ''
      state.assigneeFilter = ''
    },
    setStatusMessage(state, action: PayloadAction<BoardStatusMessage | null>) {
      state.statusMessage = action.payload
    },
    clearStatusMessage(state) {
      state.statusMessage = null
    },
    setBusyTaskId(state, action: PayloadAction<string | null>) {
      state.busyTaskId = action.payload
    },
    setCopiedTaskId(state, action: PayloadAction<string | null>) {
      state.copiedTaskId = action.payload
    },
    setTrackerCopyEnabled(state, action: PayloadAction<boolean>) {
      state.trackerCopyEnabled = action.payload
    },
  },
})

export const {
  setMeetingFilter,
  setAssigneeFilter,
  resetFilters,
  setStatusMessage,
  clearStatusMessage,
  setBusyTaskId,
  setCopiedTaskId,
  setTrackerCopyEnabled,
} = boardSlice.actions

export const boardReducer = boardSlice.reducer

type WithBoardState = { board: BoardSliceState }

export const selectBoardState = (state: WithBoardState): BoardSliceState => state.board
export const selectMeetingFilter = (state: WithBoardState): string => state.board.meetingFilter
export const selectAssigneeFilter = (state: WithBoardState): string => state.board.assigneeFilter
export const selectStatusMessage = (state: WithBoardState): BoardStatusMessage | null => state.board.statusMessage
export const selectBusyTaskId = (state: WithBoardState): string | null => state.board.busyTaskId
export const selectCopiedTaskId = (state: WithBoardState): string | null => state.board.copiedTaskId
export const selectTrackerCopyEnabled = (state: WithBoardState): boolean => state.board.trackerCopyEnabled
export const selectHasActiveFilters = (state: WithBoardState): boolean =>
  Boolean(state.board.meetingFilter || state.board.assigneeFilter)

export default boardSlice.reducer
