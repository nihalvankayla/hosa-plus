import { createContext, useContext } from 'react'

// Who is logged in, their chosen event, and whether they are an officer.
const AccountContext = createContext(null)
export const AccountProvider = AccountContext.Provider

export function useAccount() {
  const context = useContext(AccountContext)
  if (!context) throw new Error('useAccount must be used inside AccountProvider')
  return context
}
