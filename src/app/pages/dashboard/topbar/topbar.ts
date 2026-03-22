import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'core/services/auth';

@Component({
  selector: 'app-topbar',
  imports: [],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar {

  constructor(
    public authService:AuthService,
    private readonly _router:Router
  ) {
    
  }


  isUserMenuOpen = signal(false);


   toggleUserMenu(): void {
    this.isUserMenuOpen.update(v => !v);
  }

  closeMenu(): void {
    this.isUserMenuOpen.set(false);
  }

 async logout(): Promise<void> {
    this.closeMenu();
    this.authService.logout();
  }
}
