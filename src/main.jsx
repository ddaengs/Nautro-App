import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import '@mantine/core/styles.css'
import { AuthProvider } from './lib/authContext.jsx'
import App from './App.jsx'
import { theme } from './theme.js'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <AuthProvider>
        <App />
      </AuthProvider>
    </MantineProvider>
  </StrictMode>,
)
