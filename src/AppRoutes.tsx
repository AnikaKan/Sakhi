// Sakhi Lite routes. The coordinator's groups are the home screen; the learner self-study screens,
// diagnostic, separate Coach View and presentation demo of v1 are not part of this MVP.
import { Navigate, Route, Routes } from 'react-router-dom'
import { LessonRoute } from './learning/ui/LessonExperience'
import { MoneyTool, PriceTool } from './helper/screens'
import { LiteHome, SessionScreen, ToolsScreen } from './lite/screens'
import { AddDidiScreen, DidiScreen, NewSessionScreen } from './lite/coach'
import { SessionsScreen } from './lite/sessionsList'
import { AskScreen } from './ask/AskPanel'
import { LessonEditScreen, LessonPlansScreen, NewLessonScreen } from './lessons/screens'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<LiteHome />} />
      <Route path="/didi/:id" element={<DidiScreen />} />
      <Route path="/new-session" element={<NewSessionScreen />} />
      <Route path="/add-didi" element={<AddDidiScreen />} />
      <Route path="/add-didi/:groupId" element={<AddDidiScreen />} />
      <Route path="/sessions" element={<SessionsScreen />} />
      <Route path="/session/:groupId" element={<SessionScreen />} />
      <Route path="/session/:groupId/one/:learnerId" element={<SessionScreen />} />
      <Route path="/ask" element={<AskScreen />} />
      <Route path="/tools" element={<ToolsScreen />} />
      <Route path="/helper" element={<Navigate to="/tools" replace />} />
      <Route path="/helper/price" element={<PriceTool />} />
      <Route path="/helper/money" element={<MoneyTool />} />
      <Route path="/lesson-plans" element={<LessonPlansScreen />} />
      <Route path="/lesson-plans/new" element={<NewLessonScreen />} />
      <Route path="/lesson-plans/:id" element={<LessonEditScreen />} />
      <Route path="/lessons/:id" element={<LessonRoute />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
