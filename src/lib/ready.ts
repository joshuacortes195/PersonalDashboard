import { createContext, useContext } from 'react'

// flips to true once the boot screen is gone, so things wait to animate until you can see them
export const ReadyContext = createContext(false)

// lets any component ask if the boot screen is done
export const useReady = () => useContext(ReadyContext)
