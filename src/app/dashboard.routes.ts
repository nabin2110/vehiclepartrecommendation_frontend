import { Routes } from "@angular/router";
import { authGuard } from "../core/guard/auth-guard";
import { DashboardLayout } from "@pages/dashboard/dashboard-layout/dashboard-layout";

export const dashboardRoutes:Routes = [
    {
        path:'dashboard',
        canActivate:[authGuard],
        component:DashboardLayout,
        children:[
            {
                path:"",
                loadComponent:()=>import('./pages/dashboard/dashboard').then(c => c.Dashboard)
            },
        ]
    },
];