import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from "@angular/router";

@Component({
  selector: 'app-category',
  imports: [
    RouterLink,
    MatButtonModule

  ],
  templateUrl: './category.html',
  styleUrl: './category.scss',
})
export class Category {

}
