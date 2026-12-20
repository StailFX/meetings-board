import {
  clearStatusMessage,
  createBoardStore,
  resetFilters,
  selectAssigneeFilter,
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
} from '../src/store'

test('changing one board cannot enable copying or clear the meeting filter of another', () => {
  const personal = createBoardStore({ trackerCopyEnabled: false, meetingFilter: 'm1' })
  const shared = createBoardStore()
  shared.dispatch(setAssigneeFilter('Анна'))
  expect(selectHasActiveFilters(shared.getState())).toBe(true)
  shared.dispatch(resetFilters())
  shared.dispatch(setTrackerCopyEnabled(true))

  expect(selectHasActiveFilters(shared.getState())).toBe(false)
  expect(selectTrackerCopyEnabled(personal.getState())).toBe(false)
  expect(selectMeetingFilter(personal.getState())).toBe('m1')
  expect(selectHasActiveFilters(personal.getState())).toBe(true)
})

test('resetting filters preserves pending work, copy confirmation and the tracker restriction', () => {
  const store = createBoardStore()
  store.dispatch(setMeetingFilter('m2'))
  store.dispatch(setAssigneeFilter('Анна'))
  store.dispatch(setBusyTaskId('t1'))
  store.dispatch(setCopiedTaskId('t2'))
  store.dispatch(setTrackerCopyEnabled(false))
  expect(selectAssigneeFilter(store.getState())).toBe('Анна')
  expect(selectMeetingFilter(store.getState())).toBe('m2')

  store.dispatch(resetFilters())
  expect(selectHasActiveFilters(store.getState())).toBe(false)
  expect(selectBusyTaskId(store.getState())).toBe('t1')
  expect(selectCopiedTaskId(store.getState())).toBe('t2')
  expect(selectTrackerCopyEnabled(store.getState())).toBe(false)
})

test('clearing a failed update leaves the last copied task available', () => {
  const store = createBoardStore()
  store.dispatch(setCopiedTaskId('t2'))
  store.dispatch(setBusyTaskId('t1'))
  store.dispatch(setStatusMessage({ text: 'Поручение принято' }))
  store.dispatch(setStatusMessage({ text: 'Ошибка сохранения', error: true }))
  store.dispatch(setBusyTaskId(null))
  expect(selectStatusMessage(store.getState())).toEqual({ text: 'Ошибка сохранения', error: true })
  expect(selectBusyTaskId(store.getState())).toBeNull()

  store.dispatch(clearStatusMessage())
  expect(selectStatusMessage(store.getState())).toBeNull()
  expect(selectCopiedTaskId(store.getState())).toBe('t2')
})
