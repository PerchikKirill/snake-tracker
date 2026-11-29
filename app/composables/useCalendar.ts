import { computed } from 'vue'
import { feedingIcs } from '~/utils/ics'
import { downloadFile } from '~/utils/share'
import { toDateInput } from '~/utils/dates'

/** Calendar reminders for the next planned feeding (work while the app is closed). */
export function useCalendar() {
  const store = useSnakeStore()
  const next = computed(() => store.status.value.nextDate)
  /** Not during a shed: the planned date isn't meaningful then. */
  const available = computed(() => !!next.value && !['shedding', 'postponed'].includes(store.status.value.state))

  function addNextFeeding() {
    if (!next.value) return
    const p = store.settings.value.reminderPreferences
    downloadFile(
      `feeding-${toDateInput(next.value)}.ics`,
      'text/calendar',
      feedingIcs(store.pet.value.name, next.value, p.dayBefore, p.dayOf)
    )
  }

  return { next, available, addNextFeeding }
}
