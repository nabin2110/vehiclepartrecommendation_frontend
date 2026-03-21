import { Routes } from '@angular/router';
import { guestGuard } from '../core/guard/guest-guard-guard';
import { dashboardRoutes } from './dashboard.routes';

export const routes: Routes = [
    {
        path:"",
        loadComponent:()=>import("@pages/public/home/home").then(c => c.Home)
    },
    {
        path:'login',
        loadComponent:()=>import('./pages/auth/login/login/login').then(c => c.Login),
        canActivate:[guestGuard]
    },
    ...dashboardRoutes,
    { path: '**', redirectTo: 'login' },
];
