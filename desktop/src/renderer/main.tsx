import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './ui/App'
import './ui/styles/app.css'

// 挂载桌面端渲染进程根容器
const gen_rong_qi = document.getElementById('root')!
createRoot(gen_rong_qi).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
