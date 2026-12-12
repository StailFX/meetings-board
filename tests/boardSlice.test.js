const {
  clearStatusMessage,
  createBoardStore,
  initialBoardState,
  resetFilters,
  selectAssigneeFilter,
  selectBoardState,
  selectBusyTaskId,
  selectCopiedTaskId,
  selectHasActiveFilters,
  selectMeetingFilter,
  selectStatusMessage,
  selectTrackerCopyEnabled,
  setAssigneeFilter,
  setBusyTaskId,
  setCopiedTaskId,
  setMeetingFilter,
  setStatusMessage,
  setTrackerCopyEnabled,
} = require('../src/store')

test('initializes with clean default state and supports isolated store instances', () => {
  const first = createBoardStore()
  const second = createBoardStore({ trackerCopyEnabled: false, meetingFilter: 'm1' })

  expect(selectBoardState(first.getState())).toEqual(initialBoardState)
  expect(selectTrackerCopyEnabled(first.getState())).toBe(true)
  expect(selectHasActiveFilters(first.getState())).toBe(false)

  expect(selectTrackerCopyEnabled(second.getState())).toBe(false)
  expect(selectMeetingFilter(second.getState())).toBe('m1')
  expect(selectHasActiveFilters(second.getState())).toBe(true)
})

test('updates and resets filters, status message, busy task, copied task, and trackerCopyEnabled', () => {
  const store = createBoardStore()

  store.dispatch(setMeetingFilter('m2'))
  store.dispatch(setAssigneeFilter('Анна'))
  expect(selectMeetingFilter(store.getState())).toBe('m2')
  expect(selectAssigneeFilter(store.getState())).toBe('Анна')
  expect(selectHasActiveFilters(store.getState())).toBe(true)

  store.dispatch(resetFilters())
  expect(selectMeetingFilter(store.getState())).toBe('')
  expect(selectAssigneeFilter(store.getState())).toBe('')
  expect(selectHasActiveFilters(store.getState())).toBe(false)

  store.dispatch(setStatusMessage({ text: 'Поручение принято' }))
  expect(selectStatusMessage(store.getState())).toEqual({ text: 'Поручение принято' })
  store.dispatch(setStatusMessage({ text: 'Ошибка сохранения', error: true }))
  expect(selectStatusMessage(store.getState())).toEqual({ text: 'Ошибка сохранения', error: true })
  store.dispatch(clearStatusMessage())
  expect(selectStatusMessage(store.getState())).toBeNull()

  store.dispatch(setBusyTaskId('t1'))
  expect(selectBusyTaskId(store.getState())).toBe('t1')
  store.dispatch(setBusyTaskId(null))
  expect(selectBusyTaskId(store.getState())).toBeNull()

  store.dispatch(setCopiedTaskId('t2'))
  expect(selectCopiedTaskId(store.getState())).toBe('t2')
  store.dispatch(setCopiedTaskId(null))
  expect(selectCopiedTaskId(store.getState())).toBeNull()

  store.dispatch(setTrackerCopyEnabled(false))
  expect(selectTrackerCopyEnabled(store.getState())).toBe(false)
  store.dispatch(setTrackerCopyEnabled(true))
  expect(selectTrackerCopyEnabled(store.getState())).toBe(true)
})
