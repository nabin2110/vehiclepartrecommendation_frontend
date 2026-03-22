import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from 'core/services/auth';


export interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: number;
}
@Component({
  selector: 'app-dashboard-sidebar',
  imports: [
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './dashboard-sidebar.html',
  styleUrl: './dashboard-sidebar.scss',
})
export class DashboardSidebar {

  constructor(
  ){

  }

  overviewNav: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Categories', icon: 'dashboard', route: '/dashboard/categories' },
    { label: 'Orders',    icon: 'orders',    route: '/dashboard/orders',   badge: 12 },
    { label: 'Products',  icon: 'products',  route: '/dashboard/products' },
    { label: 'Customers', icon: 'customers', route: '/dashboard/customers' },
  ];

  storeNav: NavItem[] = [
    { label: 'Inventory',  icon: 'inventory',  route: '/dashboard/inventory'  },
    { label: 'Promotions', icon: 'promotions', route: '/dashboard/promotions' },
    { label: 'Analytics',  icon: 'analytics',  route: '/dashboard/analytics'  },
  ];

  systemNav: NavItem[] = [
    { label: 'Settings', icon: 'settings', route: '/dashboard/settings' },
  ];



}
