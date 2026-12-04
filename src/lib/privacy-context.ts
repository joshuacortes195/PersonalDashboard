import { createContext, useContext } from 'react'

// true while dollar amounts are hidden, they start hidden every time the page opens
export const PrivacyContext = createContext(true)

// lets any tile ask if money should be blurred
export const useHidden = () => useContext(PrivacyContext)
