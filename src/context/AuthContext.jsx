import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const HARDCODED_EMAIL = 'admin@reprography.com'
const HARDCODED_PASSWORD = 'Reprint@2025'

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => sessionStorage.getItem('auth') === 'true'
  )

  const login = (email, password) => {
    if (email === HARDCODED_EMAIL && password === HARDCODED_PASSWORD) {
      sessionStorage.setItem('auth', 'true')
      setIsAuthenticated(true)
      return true
    }
    return false
  }

  const logout = () => {
    sessionStorage.removeItem('auth')
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
