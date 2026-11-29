import { ref } from 'vue'

interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  danger?: boolean
}

const state = ref<(ConfirmOptions & { open: boolean, resolve?: (v: boolean) => void })>({ open: false, title: '' })

export function useConfirm() {
  return {
    state,
    ask(opts: ConfirmOptions): Promise<boolean> {
      state.value.resolve?.(false)
      return new Promise((resolve) => {
        state.value = { ...opts, open: true, resolve }
      })
    },
    answer(v: boolean) {
      state.value.resolve?.(v)
      state.value = { ...state.value, open: false, resolve: undefined }
    }
  }
}
