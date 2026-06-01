import { Routes } from '@angular/router';
import { HostCreateSessionPage } from './pages/host-create-session-page/host-create-session.page';
import { JoinPage } from './pages/join-page/join.page';
import { RoomPage } from './pages/room-page/room.page';
import { PresenterPage } from './pages/presenter-page/presenter.page';
import { PollBuilderPage } from './pages/poll-builder-page/poll-builder.page';
import { HostSharePage } from './pages/host-share-page/host-share.page';
import { LandingPage } from './pages/landing-page/landing.page';
import { LoginPage } from './pages/login-page/login.page';
import { RegisterPage } from './pages/register-page/register.page';
import { AnalyticsPage } from './pages/analytics/analytics.page';

export const routes: Routes = [
  { path: '', component: LandingPage },
  { path: 'host', component: HostCreateSessionPage },
  { path: 'join', component: JoinPage },
  { path: 's/:code', component: RoomPage },
  { path: 'presenter/:code', component: PresenterPage },
  { path: 'host/:code/poll', component: PollBuilderPage },
  { path: 'host/:code/share', component: HostSharePage },
  { path:'dashboard',
    loadComponent:()=>import('./pages/dashboard-page/dashboard.page').then(m=>m.DashboardPage)},
  {path: 'auth/login', loadComponent:()=>LoginPage},
  {path: 'auth/register', loadComponent:()=>RegisterPage},
  {path: 'analytics', component: AnalyticsPage},
  { path: '**', redirectTo: '' }
];