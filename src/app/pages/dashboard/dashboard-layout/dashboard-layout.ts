import { Component } from '@angular/core';
import { DashboardSidebar } from "../dashboard-sidebar/dashboard-sidebar";
import { Topbar } from "../topbar/topbar";
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-dashboard-layout',
  imports: [DashboardSidebar, Topbar, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.scss',
})
export class DashboardLayout {

}
