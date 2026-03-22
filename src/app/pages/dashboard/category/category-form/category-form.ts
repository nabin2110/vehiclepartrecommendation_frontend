import { Component, OnInit, signal } from '@angular/core';
import {
  FormBuilder, FormGroup,
  ReactiveFormsModule, Validators
} from '@angular/forms';
import { RouterLink }            from '@angular/router';
import { MatButtonModule }       from '@angular/material/button';
import { MatFormFieldModule }    from '@angular/material/form-field';
import { MatInputModule }        from '@angular/material/input';
import { MatIconModule }         from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ValidationError } from "core/shared/validation-error/validation-error";

@Component({
  selector:    'app-category-form',
  standalone:  true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
    ValidationError
],
  templateUrl: './category-form.html',
  styleUrl:    './category-form.scss',
})
export class CategoryForm implements OnInit {

  categoryForm!: FormGroup;
  isLoading     = signal(false);
  previewUrl    = signal<string | null>(null);
  selectedFile  = signal<File | null>(null);
  isDragging    = signal(false);

  constructor(private readonly _fb: FormBuilder) {}

  ngOnInit(): void {
    this.categoryForm = this._fb.group({
      name:      ['', [Validators.required, Validators.maxLength(100)]],
      image_url: [''],
    });
  }

  get name() { return this.categoryForm.get('name')!; }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.handleFile(file);
  }

  onDragOver(e: DragEvent): void  { e.preventDefault(); this.isDragging.set(true);  }
  onDragLeave(e: DragEvent): void { e.preventDefault(); this.isDragging.set(false); }
  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files[0];
    if (file) this.handleFile(file);
  }

  private handleFile(file: File): void {
    this.selectedFile.set(file);
    const reader = new FileReader();
    reader.onload = (e) => this.previewUrl.set(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    this.isLoading.set(true);
    // your API call here
  }
}