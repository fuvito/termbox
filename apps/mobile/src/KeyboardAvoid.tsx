import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'

// Keeps a form's fields above the keyboard on Android, where the system does not do it
// for apps drawing edge to edge. iOS handles it with the scroll view's own setting.
// The view only shrinks by the part of it the keyboard actually covers, so it does not
// add space when the system has already resized the window.
export function KeyboardAvoid({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS === 'android'} behavior="height">
      {children}
    </KeyboardAvoidingView>
  )
}
