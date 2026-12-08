import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from '@/layouts/AppLayout'
import Home from '@/pages/Home'
import ComingSoon from '@/pages/ComingSoon'
import NotFound from '@/pages/NotFound'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { RequireAdmin, RequireRoles } from '@/features/admin/RequireRole'
import { LoadingState } from '@/components/ui'

// Sign-in pulls in the form and validation libraries (about a third of the old main script), so it loads only when needed.
const AuthForm = lazy(() => import('@/features/auth/AuthForm'))
const GetHelp = lazy(() => import('@/pages/GetHelp'))
const PolicyPage = lazy(() => import('@/pages/PolicyPage'))
const PolicyIndex = lazy(() => import('@/pages/PolicyPage').then(m => ({ default: m.PolicyIndex })))
const About = lazy(() => import('@/pages/About'))
const MyAreaLayout = lazy(() => import('@/layouts/MyAreaLayout'))
const Overview = lazy(() => import('@/pages/me/Overview'))
const Mood = lazy(() => import('@/pages/me/Mood'))
const Journal = lazy(() => import('@/pages/me/Journal'))
const JournalEditor = lazy(() => import('@/pages/me/JournalEditor'))
const SafePlan = lazy(() => import('@/pages/me/SafePlan'))
const TrustedContacts = lazy(() => import('@/pages/me/TrustedContacts'))
const Saved = lazy(() => import('@/pages/me/Saved'))
const Settings = lazy(() => import('@/pages/me/Settings'))
const Feeling = lazy(() => import('@/pages/Feeling'))
const NotSure = lazy(() => import('@/pages/NotSure'))
const CalmCenter = lazy(() => import('@/pages/calm/CalmCenter'))
const ExercisePage = lazy(() => import('@/pages/calm/ExercisePage'))
const CustomBreathing = lazy(() => import('@/pages/calm/CustomBreathing'))
const Rescue = lazy(() => import('@/pages/calm/Rescue'))
const Library = lazy(() => import('@/pages/learn/Library'))
const ArticlePage = lazy(() => import('@/pages/learn/Article'))
const Resources = lazy(() => import('@/pages/Resources'))
const ResourceDetail = lazy(() => import('@/pages/ResourceDetail'))
const ResourceTopic = lazy(() => import('@/pages/ResourceTopic'))
const ArticleTopic = lazy(() => import('@/pages/learn/Topic'))
const Faq = lazy(() => import('@/pages/Faq'))
const FaqDetail = lazy(() => import('@/pages/FaqDetail'))
const HelpCountry = lazy(() => import('@/pages/help/Country'))
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))
const AdminHome = lazy(() => import('@/pages/admin/AdminHome'))
const AdminList = lazy(() => import('@/pages/admin/AdminList'))
const AdminEdit = lazy(() => import('@/pages/admin/AdminEdit'))
const AdminPerformance = lazy(() => import('@/pages/admin/AdminPerformance'))
const SeoLayout = lazy(() => import('@/pages/admin/seo/SeoLayout'))
const SeoHealth = lazy(() => import('@/pages/admin/seo/SeoHealth'))
const SeoGlobalSettings = lazy(() => import('@/pages/admin/seo/SeoGlobal'))
const SeoPages = lazy(() => import('@/pages/admin/seo/SeoPages'))
const SeoSearchEngines = lazy(() => import('@/pages/admin/seo/SeoSearchEngines'))
const VolunteerInfo = lazy(() => import('@/pages/volunteer/Info'))
const VolunteerApply = lazy(() => import('@/pages/volunteer/Apply'))
const VolunteerDashboard = lazy(() => import('@/pages/volunteer/Dashboard'))
const AdminVolunteers = lazy(() => import('@/pages/admin/AdminVolunteers'))
const Talk = lazy(() => import('@/pages/Talk'))
const Chat = lazy(() => import('@/pages/talk/Chat'))
const Report = lazy(() => import('@/pages/Report'))
const Queue = lazy(() => import('@/pages/volunteer/Queue'))
const Supervisor = lazy(() => import('@/pages/staff/Supervisor'))
const Safeguarding = lazy(() => import('@/pages/staff/Safeguarding'))
const IncidentDetail = lazy(() => import('@/pages/staff/Safeguarding').then(m => ({ default: m.IncidentDetail })))
const AdminChat = lazy(() => import('@/pages/admin/AdminChat'))
const Directory = lazy(() => import('@/pages/directory/Directory'))
const ProDetail = lazy(() => import('@/pages/directory/Detail').then(m => ({ default: m.ProDetail })))
const OrgDetail = lazy(() => import('@/pages/directory/Detail').then(m => ({ default: m.OrgDetail })))
const Referrals = lazy(() => import('@/pages/me/Referrals'))
const ProPortal = lazy(() => import('@/pages/pro/Portal'))
const AdminProfessionals = lazy(() => import('@/pages/admin/AdminProfessionals'))
const SearchPage = lazy(() => import('@/pages/Search'))

const soon = (title: string, text: string, phase: string) => <ComingSoon title={title} text={text} phase={phase} />

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="get-help" element={<GetHelp />} />
            <Route path="get-help/:country" element={<HelpCountry />} />
            <Route path="p" element={<PolicyIndex />} />
            <Route path="p/:slug" element={<PolicyPage />} />
            <Route path="about" element={<About />} />
            <Route path="sign-in" element={<AuthForm mode="sign-in" />} />
            <Route path="sign-up" element={<AuthForm mode="sign-up" />} />
            <Route path="feeling" element={<Feeling />} />
            <Route path="not-sure" element={<NotSure />} />
            <Route element={<RequireAuth><MyAreaLayout /></RequireAuth>}>
              <Route path="dashboard" element={<Overview />} />
              <Route path="mood" element={<Mood />} />
              <Route path="journal" element={<Journal />} />
              <Route path="journal/new" element={<JournalEditor />} />
              <Route path="journal/:id" element={<JournalEditor />} />
              <Route path="safe-plan" element={<SafePlan />} />
              <Route path="trusted-contacts" element={<TrustedContacts />} />
              <Route path="referrals" element={<Referrals />} />
              <Route path="saved" element={<Saved />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="admin" element={<RequireAuth><RequireAdmin><AdminLayout /></RequireAdmin></RequireAuth>}>
              <Route index element={<AdminHome />} />
              <Route path="professionals" element={<AdminProfessionals />} />
              <Route path="chat" element={<AdminChat />} />
              <Route path="volunteers" element={<AdminVolunteers />} />
              <Route path="performance" element={<AdminPerformance />} />
              <Route path="seo" element={<SeoLayout />}>
                <Route index element={<SeoHealth />} />
                <Route path="global" element={<SeoGlobalSettings />} />
                <Route path="pages" element={<SeoPages />} />
                <Route path="search-engines" element={<SeoSearchEngines />} />
              </Route>
              <Route path="content/:table" element={<AdminList />} />
              <Route path="content/:table/new" element={<AdminEdit />} />
              <Route path="content/:table/:key" element={<AdminEdit />} />
            </Route>
            <Route path="calm" element={<CalmCenter />} />
            <Route path="calm/rescue" element={<Rescue />} />
            <Route path="calm/breathing/custom" element={<CustomBreathing />} />
            <Route path="calm/:kind/:slug" element={<ExercisePage />} />
            <Route path="learn" element={<Library />} />
            <Route path="learn/topic/:slug" element={<ArticleTopic />} />
            <Route path="learn/:slug" element={<ArticlePage />} />
            <Route path="resources" element={<Resources />} />
            <Route path="resources/topic/:slug" element={<ResourceTopic />} />
            <Route path="resources/:slug" element={<ResourceDetail />} />
            <Route path="faq" element={<Faq />} />
            <Route path="faq/:slug" element={<FaqDetail />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="talk" element={<Talk />} />
            <Route path="chat/:id" element={<RequireAuth><Chat /></RequireAuth>} />
            <Route path="report" element={<RequireAuth><Report /></RequireAuth>} />
            <Route path="volunteer/queue" element={<RequireAuth><RequireRoles roles={['volunteer']} title="Support queue"><Queue /></RequireRoles></RequireAuth>} />
            <Route path="supervisor" element={<RequireAuth><RequireRoles roles={['supervisor']} title="Supervisor"><Supervisor /></RequireRoles></RequireAuth>} />
            <Route path="safeguarding" element={<RequireAuth><RequireRoles roles={['safeguarding_admin', 'admin', 'super_admin']} title="Safeguarding"><Safeguarding /></RequireRoles></RequireAuth>} />
            <Route path="safeguarding/incidents/:id" element={<RequireAuth><RequireRoles roles={['safeguarding_admin', 'admin', 'super_admin']} title="Safeguarding"><IncidentDetail /></RequireRoles></RequireAuth>} />
            <Route path="professional-help" element={<Directory />} />
            <Route path="professional-help/p/:id" element={<ProDetail />} />
            <Route path="professional-help/o/:id" element={<OrgDetail />} />
            <Route path="pro" element={<RequireAuth><ProPortal /></RequireAuth>} />
            <Route path="volunteer" element={<VolunteerInfo />} />
            <Route path="volunteer/apply" element={<RequireAuth><VolunteerApply /></RequireAuth>} />
            <Route path="volunteer/dashboard" element={<RequireAuth><VolunteerDashboard /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
